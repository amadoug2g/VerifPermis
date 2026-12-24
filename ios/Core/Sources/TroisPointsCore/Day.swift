import Foundation

/// A calendar day, counted from 1 January 1970. No hours, no time zones once made.
public struct Day: Codable, Hashable, Comparable, Sendable {
    public var number: Int
    public init(number: Int) { self.number = number }

    private static var utc: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(secondsFromGMT: 0)!
        return c
    }

    /// The day the person sees on their own calendar at that instant.
    public init(_ date: Date, calendar: Calendar) {
        var local = Calendar(identifier: .gregorian)
        local.timeZone = calendar.timeZone
        let parts = local.dateComponents([.year, .month, .day], from: date)
        let midnight = Day.utc.date(from: parts)!
        number = Int((midnight.timeIntervalSince1970 / 86_400).rounded())
    }

    /// Noon of this day in the given calendar, safe to show in a date picker.
    public func date(calendar: Calendar) -> Date {
        var parts = Day.utc.dateComponents([.year, .month, .day], from: Date(timeIntervalSince1970: Double(number) * 86_400))
        parts.hour = 12
        var local = Calendar(identifier: .gregorian)
        local.timeZone = calendar.timeZone
        return local.date(from: parts)!
    }

    public static func < (a: Day, b: Day) -> Bool { a.number < b.number }
    public static func + (a: Day, days: Int) -> Day { Day(number: a.number + days) }
    public static func - (a: Day, days: Int) -> Day { Day(number: a.number - days) }
}

/// Where "now" comes from, so that tests and screenshots can fix it.
public struct AppClock: Sendable {
    public var now: @Sendable () -> Date
    public var calendar: Calendar
    public init(now: @escaping @Sendable () -> Date, calendar: Calendar) { self.now = now; self.calendar = calendar }
    public static var system: AppClock { AppClock(now: { Date() }, calendar: .current) }
    public static func fixed(_ date: Date, calendar: Calendar) -> AppClock { AppClock(now: { date }, calendar: calendar) }
    public var today: Day { Day(now(), calendar: calendar) }
}
