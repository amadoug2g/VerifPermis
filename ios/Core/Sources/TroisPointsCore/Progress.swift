import Foundation

public struct Preferences: Codable, Hashable, Sendable {
    public var exam: Day?
    public var reminder = false
    /// Minutes after midnight.
    public var reminderMinute = 18 * 60 + 30
    public var haptics = true
    public init() {}
}

/// Everything the app remembers.
public struct Logbook: Codable, Hashable, Sendable {
    public static let currentVersion = 1
    public var version = Logbook.currentVersion
    public var cards: [String: Card] = [:]
    public var session: ExamSession?
    public var preferences = Preferences()
    public var onboarded = false
    /// The six digits showing on the dashboard.
    public var odometer = 48_200
    public var lastSweep: Day?
    /// Times each scenario was run to the end.
    public var played: [String: Int] = [:]
    public var lastScenario: String?
    // Added by build 2. Optional, so that a file written by build 1 reads as it is.
    public var atExam: ExamSnapshot?
    public var result: ExamResult?
    public init() {}

    // MARK: rules

    public mutating func apply(_ grade: ExamSession.Grade?, today: Day) {
        guard let grade else { return }
        cards[grade.question] = ReviewScheduler.record(cards[grade.question], correct: grade.correct, today: today, exam: preferences.exam)
    }

    public func due(in library: ContentLibrary, today: Day) -> [String] {
        ReviewScheduler.due(cards, today: today, exam: preferences.exam).filter { library.questions[$0] != nil }
    }

    /// Forget sessions that point at content that no longer exists.
    public mutating func drop(missingFrom library: ContentLibrary) {
        if let s = session, s.phase == .finished || s.items.isEmpty || !s.items.indices.contains(s.index)
            || s.items.contains(where: { library.questions[$0.question] == nil }) {
            session = nil
        }
    }

    /// The scenario the counter stops on: never played first, then the weakest.
    public func pickScenario<R: RandomNumberGenerator>(from library: ContentLibrary, in range: ClosedRange<Int> = 0...99, using random: inout R) -> Scenario? {
        var pool = library.scenarios.filter { range.contains($0.value) }
        if pool.count > 1 { pool.removeAll { $0.number == lastScenario } }
        let weight: (Scenario) -> (Int, Double) = { (min(self.played[$0.number] ?? 0, 1), Readiness.share($0, cards: self.cards)) }
        guard let lowest = pool.map(weight).min(by: <) else { return nil }
        return pool.filter { weight($0) == lowest }.randomElement(using: &random)
    }
}

/// One JSON file. Written whole or not at all. A file we cannot read is moved aside, never overwritten.
public struct ProgressStore: Sendable {
    public let url: URL
    public init(url: URL) { self.url = url }

    private struct Header: Decodable { var version: Int }

    public func load(now: Date = Date()) -> (progress: Logbook, movedAside: URL?) {
        guard FileManager.default.fileExists(atPath: url.path) else { return (Logbook(), nil) }
        do {
            let data = try Data(contentsOf: url)
            let header = try JSONDecoder().decode(Header.self, from: data)
            guard header.version == Logbook.currentVersion else { throw CocoaError(.fileReadUnknown) }
            return (try JSONDecoder().decode(Logbook.self, from: data), nil)
        } catch {
            let base = url.deletingPathExtension().lastPathComponent
            let stamp = Int(now.timeIntervalSince1970)
            var aside = url.deletingLastPathComponent().appendingPathComponent("\(base).unreadable-\(stamp).json")
            var n = 1
            while FileManager.default.fileExists(atPath: aside.path) {
                n += 1
                aside = url.deletingLastPathComponent().appendingPathComponent("\(base).unreadable-\(stamp)-\(n).json")
            }
            try? FileManager.default.moveItem(at: url, to: aside)
            return (Logbook(), aside)
        }
    }

    public func save(_ progress: Logbook) throws {
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        let encoder = JSONEncoder()
        encoder.outputFormatting = .sortedKeys
        try encoder.encode(progress).write(to: url, options: .atomic)
    }
}
