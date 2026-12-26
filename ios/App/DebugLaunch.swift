import Foundation
import TroisPointsCore

extension AppModel {
    /// The model for a real launch. In debug builds, launch arguments can set up any screen:
    /// `-uiTest` (throwaway progress), `-seed fresh|mid`, `-screen <name>`, `-today yyyy-MM-dd`, `-still`, `-keep`.
    static func launch() -> AppModel {
        #if DEBUG
        let arguments = ProcessInfo.processInfo.arguments
        func value(_ name: String) -> String? {
            arguments.firstIndex(of: name).flatMap { arguments.indices.contains($0 + 1) ? arguments[$0 + 1] : nil }
        }
        if arguments.contains("-uiTest") {
            let url = FileManager.default.temporaryDirectory.appendingPathComponent("ui-test-progress.json")
            if !arguments.contains("-keep") { try? FileManager.default.removeItem(at: url) }
            var clock = AppClock.system
            if let text = value("-today") {
                let format = DateFormatter()
                format.locale = Locale(identifier: "en_US_POSIX")
                format.dateFormat = "yyyy-MM-dd HH:mm"
                if let date = format.date(from: text + " 09:41") { clock = .fixed(date, calendar: .current) }
            }
            let library = bundledLibrary()
            let store = ProgressStore(url: url)
            if !arguments.contains("-keep"), let seed = value("-seed") {
                try? store.save(Seed.progress(seed, library: library, today: clock.today))
            }
            let model = AppModel(library: library, store: store, clock: clock, still: arguments.contains("-still"), notices: NoNotices())
            // The simulator has no mail account: screens and tests get that case every time.
            model.canSendMail = { false }
            if let screen = value("-screen") { model.show(screen) }
            return model
        }
        #endif
        return AppModel(library: bundledLibrary(), store: ProgressStore(url: progressURL), clock: .system)
    }
}

#if DEBUG
enum Seed {
    static func progress(_ name: String, library: ContentLibrary, today: Day) -> Logbook {
        var p = Logbook()
        guard name != "new" else { return p }
        p.onboarded = true
        p.lastSweep = today
        p.odometer = 48_501
        guard name == "mid" || name == "past" else { return p }
        // "past": the same weeks of work, and an exam two days ago.
        p.preferences.exam = name == "past" ? today - 2 : today + 23
        // A believable few weeks of work, the same every time.
        for (i, scenario) in library.scenarios.enumerated() where (i * 7 + 3) % 10 < 8 {
            for (j, id) in scenario.questions.enumerated() {
                switch (i + j * 2) % 6 {
                case 0, 1, 2: p.cards[id] = Card(box: 3, due: today + 4 + i % 9, goodDays: [today - 6, today - 2])
                case 3: p.cards[id] = Card(box: 1, due: today, goodDays: [today - 1])
                case 4 where i % 3 == 0: p.cards[id] = Card(box: 0, due: today, missed: true)
                default: break
                }
            }
            p.played[scenario.number] = 1
        }
        if name == "past", let exam = p.preferences.exam { p.stamp(library.scenarios, today: exam) }
        return p
    }
}

extension AppModel {
    func show(_ screen: String) {
        debugScreen = screen
        if screen == "home-launch" { launchAgain = true }
        if screen.hasPrefix("scene-") {
            // A gesture on a given drawing, to check its zones by eye: scene-capot, scene-capot-right.
            let name = screen.split(separator: "-")[1]
            let question = library.questions.values.filter { $0.kind == .tap && $0.scene == String(name) }
                .min { $0.id < $1.id }
            guard let question else { return }
            edit { $0.session = ExamSession(review: [question.id], cards: [:]) }
            inSession = true
            if screen.hasSuffix("-right") { act { s, q in s.tap(q.targets?.first ?? "", on: q) } }
            return
        }
        guard screen.hasPrefix("exam-") || screen.hasPrefix("result") || screen == "review" else { return }
        if screen == "review" { startReview(); return }

        func first(_ kind: QuestionKind) -> Scenario? {
            // A drawing that shows well: prefer the dashboard for the tap screenshots.
            let fits: (Scenario, Int) -> Bool = { s, i in self.library.questions[s.questions[i]]?.kind == kind }
            if kind == .tap {
                return library.scenarios.first { fits($0, 0) && library.questions[$0.questions[0]]?.scene == "poste" }
                    ?? library.scenarios.first { fits($0, 0) }
            }
            return library.scenarios.first { fits($0, 0) }
        }
        let wantsChoice = screen.hasPrefix("exam-choice")
        guard let scenario = first(wantsChoice ? .choice : .tap) else { return }
        edit { $0.session = ExamSession(exam: scenario); $0.odometer = 48_600 + scenario.value }
        inSession = true

        func wrongPart(_ q: Question) -> String {
            library.parts(in: q.scene ?? "").first { !(q.targets ?? []).contains($0.id) }?.id ?? ""
        }
        func answerGeste(right: Bool) {
            act { s, q in
                if q.kind == .choice { return s.choose(right ? q.correct ?? 0 : (q.correct ?? 0) == 0 ? 1 : 0, on: q) }
                if right { return s.tap(q.targets?.first ?? "", on: q) }
                let grade = s.tap(wrongPart(q), on: q)
                _ = s.tap(q.targets?.first ?? "", on: q)
                return grade
            }
        }
        func next() { act { s, _ in s.next(); return nil } }
        func recall(_ step: String) {
            act { s, q in
                if step == "asking" { return nil }
                s.startWriting()
                s.written = "Je dirais : " + (q.points?.first?.text.lowercased() ?? q.answer)
                if step == "writing" { return nil }
                s.haveAnswer()
                for i in (q.points ?? []).indices { s.toggle(i) }
                if step == "comparing" {
                    if (q.points?.count ?? 0) > 1 { s.toggle((q.points?.count ?? 1) - 1) }
                    return nil
                }
                return s.validate(on: q)
            }
        }

        switch screen {
        case "exam-tap", "exam-choice": break
        case "exam-tap-wrong": act { s, q in s.tap(wrongPart(q), on: q) }
        case "exam-tap-right", "exam-choice-right", "exam-report": answerGeste(right: true)
        case "exam-tap-shown": answerGeste(right: false)
        case "exam-recall", "exam-write", "exam-compare", "exam-verdict":
            answerGeste(right: true); next()
            recall(["exam-recall": "asking", "exam-write": "writing", "exam-compare": "comparing"][screen] ?? "done")
        case "result", "result-miss":
            answerGeste(right: screen == "result"); next()
            recall("done"); next()
            recall("done"); next()
            if screen == "result-miss" {
                // The retry of the missed gesture.
                answerGeste(right: true); next()
            }
        default: break
        }
    }
}
#endif
