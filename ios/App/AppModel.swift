import Foundation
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

    private(set) var progress: Logbook {
        didSet {
            guard progress != oldValue else { return }
            try? store.save(progress)
            Haptics.on = progress.preferences.haptics
        }
    }

    /// The questions cover the dashboard.
    var inSession = false
    /// Set when the result screen asks for another run: the dashboard launches as soon as it appears.
    var launchAgain = false
    /// Where screenshots and UI tests want to land.
    var debugScreen: String?

    init(library: ContentLibrary, store: ProgressStore, clock: AppClock, still: Bool = false) {
        self.library = library
        self.store = store
        self.clock = clock
        self.still = still
        var progress = store.load().progress
        progress.drop(missingFrom: library)
        self.progress = progress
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
        guard let exam = progress.preferences.exam, exam >= today else { return nil }
        return exam.number - today.number
    }
    var solidCount: Int { progress.cards.values.filter(\.isSolid).count }
    func share(_ scenario: Scenario) -> Double { Readiness.share(scenario, cards: progress.cards) }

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
