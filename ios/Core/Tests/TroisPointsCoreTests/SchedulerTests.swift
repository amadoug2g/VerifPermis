import Foundation
import Testing
@testable import TroisPointsCore

@Suite("Spaced review")
struct SchedulerTests {
    @Test("Right answers on successive visits walk the boxes 1, 3, 7, 16, 35 days")
    func boxes() {
        var today = day(2026, 3, 1)
        var card: Card?
        var gaps: [Int] = []
        for _ in 0..<6 {
            card = ReviewScheduler.record(card, correct: true, today: today, exam: nil)
            gaps.append(card!.due.number - today.number)
            today = card!.due
        }
        #expect(gaps == [1, 3, 7, 16, 35, 35])
    }

    @Test("A miss sends the question back to the first box, due at once, no longer solid")
    func miss() {
        var card = ReviewScheduler.record(nil, correct: true, today: day(2026, 3, 1), exam: nil)
        card = ReviewScheduler.record(card, correct: true, today: day(2026, 3, 2), exam: nil)
        #expect(card.isSolid)
        card = ReviewScheduler.record(card, correct: false, today: day(2026, 3, 5), exam: nil)
        #expect(card.box == 0)
        #expect(card.due == day(2026, 3, 5))
        #expect(!card.isSolid)
        #expect(card.missed)
        #expect(ReviewScheduler.isDue(card, today: day(2026, 3, 5), exam: nil))
    }

    @Test("Solid means right on two different days, not twice the same evening")
    func solid() {
        var card = ReviewScheduler.record(nil, correct: true, today: day(2026, 3, 1), exam: nil)
        card = ReviewScheduler.record(card, correct: true, today: day(2026, 3, 1), exam: nil)
        #expect(!card.isSolid)
        #expect(card.box == 1)
        card = ReviewScheduler.record(card, correct: true, today: day(2026, 3, 2), exam: nil)
        #expect(card.isSolid)
    }

    @Test("With an exam on 10 March, nothing is planned after the 9th")
    func examCap() {
        var card = Card(box: 4, due: day(2026, 3, 1), goodDays: [day(2026, 2, 1), day(2026, 2, 4)])
        card = ReviewScheduler.record(card, correct: true, today: day(2026, 3, 1), exam: day(2026, 3, 10))
        #expect(card.due == day(2026, 3, 9))
    }

    @Test("A date set after the fact also pulls planned reviews forward")
    func lateExamDate() {
        let card = Card(box: 5, due: day(2026, 4, 1), goodDays: [day(2026, 3, 1)])
        #expect(!ReviewScheduler.isDue(card, today: day(2026, 3, 5), exam: nil))
        #expect(!ReviewScheduler.isDue(card, today: day(2026, 3, 5), exam: day(2026, 3, 8)))
        #expect(ReviewScheduler.isDue(card, today: day(2026, 3, 7), exam: day(2026, 3, 8)))
    }

    @Test("Once the exam is behind, the date is ignored")
    func pastExam() {
        #expect(ReviewScheduler.capped(day(2026, 5, 1), today: day(2026, 4, 1), exam: day(2026, 3, 1)) == day(2026, 5, 1))
    }

    @Test("Due questions come oldest first and the ones answered today are left alone")
    func order() {
        let today = day(2026, 3, 10)
        let cards = [
            "b": Card(box: 1, due: today - 1),
            "a": Card(box: 0, due: today, missed: true),
            "old": Card(box: 2, due: today - 5),
            "later": Card(box: 2, due: today + 2),
            "done": Card(box: 1, due: today, goodDays: [today]),
        ]
        #expect(ReviewScheduler.due(cards, today: today, exam: nil) == ["old", "b", "a"])
    }

    @Test("Readiness gives half credit for one good day and averages over scenarios")
    func readiness() {
        let scenarios = sample().scenarios
        let d = day(2026, 3, 1)
        #expect(Readiness.percent(scenarios, cards: [:]) == 0)
        var cards = ["feux": Card(due: d, goodDays: [d, d + 1])]
        // One solid question out of three, in both scenarios.
        #expect(Readiness.percent(scenarios, cards: cards) == 33)
        cards["couleur"] = Card(due: d, goodDays: [d])
        #expect(abs(Readiness.share(scenarios[0], cards: cards) - 0.5) < 1e-9)
        #expect(Readiness.percent(scenarios, cards: cards) == 41)
        for id in ["feux", "couleur", "alerte", "numeros"] { cards[id] = Card(due: d, goodDays: [d, d + 1]) }
        #expect(Readiness.percent(scenarios, cards: cards) == 100)
    }

    @Test("A day is the one on the person's calendar, even just before midnight")
    func days() {
        #expect(Day(date(2026, 3, 1, 23, 59), calendar: paris) == day(2026, 3, 1))
        #expect(Day(date(2026, 3, 2, 0, 1), calendar: paris) == day(2026, 3, 1) + 1)
        // Summer time starts on 29 March 2026: the next day is still one day later.
        #expect(day(2026, 3, 30).number - day(2026, 3, 28).number == 2)
        #expect(Day(day(2026, 3, 30).date(calendar: paris), calendar: paris) == day(2026, 3, 30))
        let clock = AppClock.fixed(date(2026, 3, 1), calendar: paris)
        #expect(clock.today == day(2026, 3, 1))
    }
}
