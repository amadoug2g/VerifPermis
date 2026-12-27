import Foundation
import Testing
import TroisPointsCore
@testable import TroisPoints

final class Recorder: Notices, @unchecked Sendable {
    var planned: [DateComponents?] = []
    func planResult(_ when: DateComponents?) { planned.append(when) }
}

@MainActor
@Suite("App")
struct AppTests {
    let library = AppModel.bundledLibrary()

    func model(seed: String? = nil) -> (AppModel, ProgressStore) {
        let store = ProgressStore(url: FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).json"))
        let clock = AppClock.fixed(Date(timeIntervalSince1970: 1_772_359_200), calendar: .current)
        if let seed { try? store.save(Seed.progress(seed, library: library, today: clock.today)) }
        return (AppModel(library: library, store: store, clock: clock, still: true, notices: NoNotices()), store)
    }

    @Test("The notice about the result follows the date and the reminder, and reset erases it all")
    func examNotice() {
        let store = ProgressStore(url: FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).json"))
        let clock = AppClock.fixed(Date(timeIntervalSince1970: 1_772_359_200), calendar: .current)
        let notices = Recorder()
        let model = AppModel(library: library, store: store, clock: clock, still: true, notices: notices)
        model.edit { $0.preferences.exam = model.today + 10 }
        #expect(notices.planned.last! == nil, "no notice while the reminder is off")
        model.edit { $0.preferences.reminder = true }
        let first = notices.planned.last!
        #expect(first?.hour == 18 && first?.minute == 30)
        model.edit { $0.preferences.exam = model.today + 20 }
        #expect(notices.planned.last! != nil && notices.planned.last! != first)
        model.edit { $0.preferences.exam = nil }
        #expect(notices.planned.last! == nil, "removing the date cancels it")
        model.edit { $0.preferences.exam = model.today + 10 }
        #expect(notices.planned.last! != nil)
        model.reset()
        #expect(notices.planned.last! == nil)
        #expect(model.progress.atExam == nil && model.progress.result == nil)
    }

    @Test("The readiness of the exam day is recorded as the learner works, and saved")
    func examFigures() {
        let (model, store) = model(seed: "mid")
        #expect(model.progress.examDayFigures?.readiness == model.readiness)
        #expect(store.load().progress.atExam == model.progress.atExam)
        model.edit { $0.cards = [:] }
        #expect(model.progress.examDayFigures?.readiness == 0)
    }

    @Test("After the exam: the question, the answer, the mail, and the figures of the day")
    func afterExam() {
        let (model, _) = model(seed: "past")
        #expect(model.asksResult && model.examPassed && model.daysToExam == nil)
        let figures = model.progress.examDayFigures
        model.edit { $0.cards = [:] }
        model.answerExam(2)
        #expect(!model.asksResult)
        #expect(model.resultMail(score: 2).body.contains("\(figures!.readiness)\u{00A0}%"))
        model.moveExam(to: model.today + 40)
        #expect(!model.examPassed && !model.asksResult)
        #expect(model.progress.examAnswer == nil)
    }

    @Test("The report of a question carries nothing of the progress")
    func report() throws {
        let (worked, _) = model(seed: "mid")
        let (new, _) = model()
        let scenario = try #require(library.scenarios.first)
        let question = try #require(library.questions[scenario.questions[1]])
        let mail = worked.problemMail(question, scenario: scenario.number, system: "26.0")
        #expect(mail == new.problemMail(question, scenario: scenario.number, system: "26.0"))
        #expect(mail.subject == "Signalement : scénario \(scenario.number), question 2")
        #expect(mail.body.contains("(\(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "?"))"))
    }

    @Test("The content shipped in the app is consistent")
    func bundled() {
        #expect(!library.scenarios.isEmpty)
        #expect(library.issues.isEmpty, "\(library.issues.joined(separator: "\n"))")
    }

    @Test("Every drawing a question points at is in the bundle, ")
    func drawings() {
        let folder = Bundle.main.url(forResource: "scenes", withExtension: nil)
        let present = folder.flatMap { try? FileManager.default.contentsOfDirectory(atPath: $0.path) } ?? []
        #expect(!present.isEmpty)
        let wanted = Set(library.questions.values.compactMap(\.scene))
        for scene in wanted.sorted() {
            #expect(SceneImages.image(scene) != nil, "missing drawing: \(scene)")
        }
    }

    @Test("The name, the identifier and the pages of the site are the ones that will be published")
    func identity() {
        #expect(Bundle.main.bundleIdentifier == "com.playgroundagc.CentVerifs")
        #expect(Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String == "100 Vérifs")
        #expect(Website.page("confidentialite").absoluteString == "https://100verifs.pages.dev/confidentialite")
        #expect(Website.page("aide").absoluteString == "https://100verifs.pages.dev/aide")
    }

    @Test("Launching sets the counter on the scenario and saves the session before anything moves")
    func launch() throws {
        let (model, store) = model()
        #expect(model.prepareExam())
        let number = try #require(model.session?.scenarioNumber)
        #expect(String(format: "%06d", model.progress.odometer).hasSuffix(number))
        #expect(store.load().progress.session == model.session)
        #expect(!model.inSession)
    }

    @Test("Stopping keeps the session, and a new launch of the app does not force it open")
    func pause() {
        let (model, store) = model()
        _ = model.prepareExam()
        model.inSession = true
        model.leave()
        let again = AppModel(library: library, store: store, clock: model.clock)
        #expect(again.session != nil)
        #expect(!again.inSession)
        again.resume()
        #expect(again.inSession)
    }

    @Test("Closing the app during a question brings the same question back")
    func interrupted() {
        let (model, store) = model()
        _ = model.prepareExam()
        model.inSession = true
        let question = model.question
        let again = AppModel(library: library, store: store, clock: model.clock)
        #expect(again.inSession)
        #expect(again.question == question)
    }

    @Test("Reset forgets the answers but not that the app was opened")
    func reset() {
        let (model, _) = model(seed: "mid")
        #expect(model.readiness > 0)
        model.reset()
        #expect(model.readiness == 0)
        #expect(model.progress.onboarded)
        #expect(model.progress.preferences.exam == nil)
    }

    @Test("The counter rolls forward only and lands on the reading")
    func reels() {
        var reels = Reels(48_501)
        let before = reels.values
        reels.roll(to: 48_607)
        #expect(zip(before, reels.values).allSatisfy { $1 >= $0 })
        #expect(reels.values.map { Int($0) % 10 } == [0, 4, 8, 6, 0, 7])
    }
}
