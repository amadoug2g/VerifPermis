import Foundation
import MessageUI
import Observation
import TroisPointsCore

/// The whole app state. Every change to the progress is written to disk at once.
@MainActor @Observable
final class AppModel {
    let library: ContentLibrary
    let clock: AppClock
    /// Animations off, for screenshots.
    let still: Bool
    @ObservationIgnored private let store: ProgressStore
    @ObservationIgnored private let notices: any Notices
    @ObservationIgnored private var planned: DateComponents?
    /// Counts the returns to the foreground, so that what depends on today's date is drawn again.
    private var wakes = 0
    /// Whether the Mail app can compose: asked each time, an account may have been added.
    @ObservationIgnored var canSendMail: @MainActor () -> Bool = { MFMailComposeViewController.canSendMail() }

    private(set) var progress: Logbook {
        didSet {
            guard progress != oldValue else { return }
            var stamped = progress
            stamped.stamp(library.scenarios, today: today)
            if stamped != progress { progress = stamped }
            try? store.save(progress)
            Haptics.on = progress.preferences.haptics
            plan()
        }
    }

    /// The questions cover the dashboard.
    var inSession = false
    /// Set when the result screen asks for another run: the dashboard launches as soon as it appears.
    var launchAgain = false
    /// Where screenshots and UI tests want to land.
    var debugScreen: String?

    init(library: ContentLibrary, store: ProgressStore, clock: AppClock, still: Bool = false, notices: any Notices = SystemNotices()) {
        self.library = library
        self.store = store
        self.clock = clock
        self.still = still
        self.notices = notices
        let saved = store.load().progress
        var progress = saved
        progress.drop(missingFrom: library)
        progress.stamp(library.scenarios, today: clock.today)
        self.progress = progress
        if progress != saved { try? store.save(progress) }
        planned = progress.resultNotice(now: clock.now(), calendar: clock.calendar)
        notices.planResult(planned)
        Haptics.on = progress.preferences.haptics
        inSession = progress.session.map { !$0.paused } ?? false
    }

    static func bundledLibrary(_ bundle: Bundle = .main) -> ContentLibrary {
        guard let content = bundle.url(forResource: "content", withExtension: "json"),
              let scenes = bundle.url(forResource: "scenes", withExtension: "json"),
              let library = try? ContentLibrary.load(content: Data(contentsOf: content), scenes: Data(contentsOf: scenes))
        else { return ContentLibrary(content: Content(version: 0, questions: [:], scenarios: []), parts: []) }
        return library
    }

    static var progressURL: URL {
        URL.applicationSupportDirectory.appendingPathComponent("progress.json")
    }

    // MARK: what the dashboard shows

    var today: Day { clock.today }
    var readiness: Int { Readiness.percent(library.scenarios, cards: progress.cards) }
    var due: [String] { progress.due(in: library, today: today) }
    var session: ExamSession? { progress.session }
    var question: Question? { session?.item.flatMap { library.questions[$0.question] } }
    var daysToExam: Int? {
        _ = wakes
        guard let exam = progress.preferences.exam, exam >= today else { return nil }
        return exam.number - today.number
    }
    var solidCount: Int { progress.cards.values.filter(\.isSolid).count }
    func share(_ scenario: Scenario) -> Double { Readiness.share(scenario, cards: progress.cards) }

    var examPassed: Bool {
        _ = wakes
        return progress.examPassed(today: today)
    }
    var asksResult: Bool {
        _ = wakes
        return progress.asksResult(today: today)
    }

    // MARK: the exam and the mails

    func wake() {
        wakes += 1
        plan()
    }

    private func plan() {
        let when = progress.resultNotice(now: clock.now(), calendar: clock.calendar)
        guard when != planned else { return }
        planned = when
        notices.planResult(when)
    }

    /// A score from 0 to 3, or nil to stop asking about this exam.
    func answerExam(_ score: Int?) {
        edit { $0.answerExam(score) }
    }

    func moveExam(to day: Day) {
        edit { $0.preferences.exam = day }
    }

    func problemMail(_ question: Question, scenario number: String?, system: String) -> Mail {
        let scenario = number.flatMap { library.scenario($0) } ?? library.scenarios.first { $0.questions.contains(question.id) }
        let info = Bundle.main.infoDictionary
        return Mail.problem(question, scenario: scenario,
                            version: info?["CFBundleShortVersionString"] as? String ?? "",
                            build: info?["CFBundleVersion"] as? String ?? "", system: system)
    }

    func resultMail(score: Int) -> Mail {
        Mail.result(score: score, figures: progress.examDayFigures, scenarios: library.scenarios.count)
    }

    // MARK: actions

    /// Chooses the scenario and saves the new session before the counter starts rolling.
    func prepareExam(in range: ClosedRange<Int> = 0...99) -> Bool {
        var random = SystemRandomNumberGenerator()
        guard let scenario = progress.pickScenario(from: library, in: range, using: &random) else { return false }
        var next = progress
        next.session = ExamSession(exam: scenario)
        let thousands = next.odometer / 100 + 1
        next.odometer = (thousands * 100 + scenario.value) % 1_000_000
        next.lastScenario = scenario.number
        progress = next
        return true
    }

    func startReview() {
        let ids = Array(due.prefix(10))
        guard !ids.isEmpty else { return }
        progress.session = ExamSession(review: ids, cards: progress.cards)
        inSession = true
    }

    func resume() {
        progress.session?.paused = false
        inSession = progress.session != nil
    }

    /// Back to the dashboard. An unfinished session is kept.
    func leave() {
        if progress.session?.phase == .finished {
            progress.session = nil
        } else {
            progress.session?.paused = true
        }
        inSession = false
    }

    func abandon() {
        progress.session = nil
        inSession = false
    }

    /// Runs one step of the session and records what it teaches.
    @discardableResult
    func act(_ step: (inout ExamSession, Question) -> ExamSession.Grade?) -> ExamSession.Phase? {
        guard var session = progress.session, let item = session.item, let question = library.questions[item.question] else { return nil }
        let grade = step(&session, question)
        var next = progress
        next.apply(grade, today: today)
        if session.phase == .finished, progress.session?.phase != .finished, let number = session.scenarioNumber {
            next.played[number, default: 0] += 1
        }
        next.session = session
        progress = next
        return session.phase
    }

    func edit(_ change: (inout Logbook) -> Void) {
        var next = progress
        change(&next)
        progress = next
    }

    func setReminder(_ on: Bool) async {
        if on {
            let ok = await Reminder.schedule(minute: progress.preferences.reminderMinute)
            edit { $0.preferences.reminder = ok }
        } else {
            Reminder.cancel()
            edit { $0.preferences.reminder = false }
        }
    }

    func reset() {
        Reminder.cancel()
        var fresh = Logbook()
        fresh.onboarded = true
        fresh.preferences.haptics = progress.preferences.haptics
        progress = fresh
        inSession = false
    }
}
