import Foundation

/// The figures as they stood on the exam day.
public struct ExamSnapshot: Codable, Hashable, Sendable {
    public var exam: Day
    public var readiness: Int
    /// Scenarios run to the end at least once.
    public var scenarios: Int
    public init(exam: Day, readiness: Int, scenarios: Int) {
        self.exam = exam; self.readiness = readiness; self.scenarios = scenarios
    }
}

/// What was said about one exam. No score means: do not ask again.
public struct ExamResult: Codable, Hashable, Sendable {
    public var exam: Day
    public var score: Int?
    public init(exam: Day, score: Int?) { self.exam = exam; self.score = score }
}

extension Logbook {
    /// Rewritten at every change up to the exam day, never after it: the last value written is
    /// therefore the one of that day, whenever it is read.
    public mutating func stamp(_ scenarios: [Scenario], today: Day) {
        guard let exam = preferences.exam, today <= exam else { return }
        atExam = ExamSnapshot(exam: exam, readiness: Readiness.percent(scenarios, cards: cards), scenarios: played.count)
    }

    /// Nil if the date passed before anything was recorded for it.
    public var examDayFigures: ExamSnapshot? { atExam?.exam == preferences.exam ? atExam : nil }

    /// The answer about the current exam date, not about an earlier one.
    public var examAnswer: ExamResult? { result?.exam == preferences.exam ? result : nil }

    /// From the day after the exam.
    public func examPassed(today: Day) -> Bool {
        preferences.exam.map { today > $0 } ?? false
    }

    public func asksResult(today: Day) -> Bool { examPassed(today: today) && examAnswer == nil }

    /// A score from 0 to 3, or nil to stop asking about this exam.
    public mutating func answerExam(_ score: Int?) {
        guard let exam = preferences.exam else { return }
        result = ExamResult(exam: exam, score: score.map { min(max($0, 0), 3) })
    }

    /// The evening after the exam, at the hour of the daily reminder, and only if that one is on.
    public func resultNotice(now: Date, calendar: Calendar) -> DateComponents? {
        guard preferences.reminder, let exam = preferences.exam, examAnswer == nil else { return nil }
        var gregorian = Calendar(identifier: .gregorian)
        gregorian.timeZone = calendar.timeZone
        var parts = gregorian.dateComponents([.year, .month, .day], from: (exam + 1).date(calendar: gregorian))
        parts.hour = preferences.reminderMinute / 60
        parts.minute = preferences.reminderMinute % 60
        guard let fire = gregorian.date(from: parts), fire > now else { return nil }
        parts.calendar = gregorian
        return parts
    }
}
