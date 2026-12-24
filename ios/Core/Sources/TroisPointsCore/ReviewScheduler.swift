import Foundation

/// What we know about one question. The same question serves several scenarios, so it is tracked once.
public struct Card: Codable, Hashable, Sendable {
    public var box: Int
    public var due: Day
    /// Different days on which it was answered right, at most the last two. A miss empties it.
    public var goodDays: [Day]
    public var missed: Bool
    public init(box: Int = 0, due: Day, goodDays: [Day] = [], missed: Bool = false) {
        self.box = box; self.due = due; self.goodDays = goodDays; self.missed = missed
    }
    public var isSolid: Bool { goodDays.count >= 2 }
    /// Half credit for one good day, full credit for two.
    public var credit: Double { isSolid ? 1 : goodDays.isEmpty ? 0 : 0.5 }
}

public enum ReviewScheduler {
    public static let intervals = [0, 1, 3, 7, 16, 35]

    /// Nothing is planned later than the eve of the exam. A date in the past no longer counts.
    public static func capped(_ due: Day, today: Day, exam: Day?) -> Day {
        guard let exam, exam > today else { return due }
        return min(due, max(today, exam - 1))
    }

    public static func record(_ card: Card?, correct: Bool, today: Day, exam: Day?) -> Card {
        var card = card ?? Card(due: today)
        if !correct {
            card.box = 0
            card.due = today
            card.goodDays = []
            card.missed = true
            return card
        }
        card.missed = false
        // A second right answer on the same day teaches nothing new about memory.
        if card.goodDays.last != today {
            card.goodDays = Array((card.goodDays + [today]).suffix(2))
            card.box = min(card.box + 1, intervals.count - 1)
        }
        card.due = capped(today + intervals[card.box], today: today, exam: exam)
        return card
    }

    public static func isDue(_ card: Card, today: Day, exam: Day?) -> Bool {
        card.goodDays.last != today && capped(card.due, today: today, exam: exam) <= today
    }

    /// Questions to bring back today, oldest and weakest first.
    public static func due(_ cards: [String: Card], today: Day, exam: Day?) -> [String] {
        cards.filter { isDue($0.value, today: today, exam: exam) }
            .sorted {
                let a = $0.value, b = $1.value
                if a.due != b.due { return a.due < b.due }
                if a.box != b.box { return a.box < b.box }
                return $0.key < $1.key
            }
            .map(\.key)
    }
}

public enum Readiness {
    /// 0 to 1: how much of a scenario's three questions is secured.
    public static func share(_ scenario: Scenario, cards: [String: Card]) -> Double {
        guard !scenario.questions.isEmpty else { return 0 }
        return scenario.questions.reduce(0) { $0 + (cards[$1]?.credit ?? 0) } / Double(scenario.questions.count)
    }

    /// The average over all scenarios.
    public static func value(_ scenarios: [Scenario], cards: [String: Card]) -> Double {
        guard !scenarios.isEmpty else { return 0 }
        return scenarios.reduce(0) { $0 + share($1, cards: cards) } / Double(scenarios.count)
    }

    /// Rounded down, so that 100 % is only shown when everything is solid.
    public static func percent(_ scenarios: [Scenario], cards: [String: Card]) -> Int {
        Int((value(scenarios, cards: cards) * 100 + 1e-9).rounded(.down))
    }
}
