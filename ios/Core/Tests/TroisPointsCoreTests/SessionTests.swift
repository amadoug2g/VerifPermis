import Foundation
import Testing
@testable import TroisPointsCore

@Suite("Exam session")
struct SessionTests {
    func exam() -> ExamSession { ExamSession(exam: sample().scenarios[0]) }

    @Test("Touching the right part first time wins the point")
    func rightTap() {
        var s = exam()
        let grade = s.tap("level", on: tapQ)
        #expect(grade == .init(question: "feux", correct: true))
        #expect(s.score == 1)
        #expect(s.items.count == 3)
    }

    @Test("Only the first tap scores: one more try, then the part is shown and the question comes back")
    func wrongThenRight() {
        var s = exam()
        #expect(s.tap("horn", on: tapQ) == .init(question: "feux", correct: false))
        #expect(s.phase == .secondTry(touched: "horn"))
        #expect(s.tap("horn", on: tapQ) == nil)
        #expect(s.tap("level", on: tapQ) == nil)
        #expect(s.phase == .revealed(.init(point: false, found: true, touched: "level")))
        #expect(s.score == 0)
        #expect(s.items.last == .init(question: "feux", isRetry: true, usesReask: true))
        #expect(s.tap("level", on: tapQ) == nil)
    }

    @Test("A colour question is answered once")
    func choice() {
        var s = exam()
        _ = s.tap("level", on: tapQ)
        s.next()
        #expect(s.choose(1, on: choiceQ) == .init(question: "couleur", correct: false))
        #expect(s.choose(0, on: choiceQ) == nil)
        #expect(s.score == 1)
    }

    @Test("Recall: all required points ticked earns the point, optional ones do not matter")
    func recallRequired() {
        #expect(!ExamSession.earns(recallQ, ticked: [0], saidFalse: false))
        #expect(ExamSession.earns(recallQ, ticked: [0, 1], saidFalse: false))
        #expect(!ExamSession.earns(recallQ, ticked: [0, 1, 2], saidFalse: true))
    }

    @Test("Recall asking for two among many is earned with any two")
    func recallSeveral() {
        #expect(!ExamSession.earns(severalQ, ticked: [3], saidFalse: false))
        #expect(ExamSession.earns(severalQ, ticked: [1, 3], saidFalse: false))
    }

    @Test("Giving up shows the answer at once and scores nothing")
    func giveUp() {
        var s = exam()
        _ = s.tap("level", on: tapQ)
        s.next()
        _ = s.choose(0, on: choiceQ)
        s.next()
        #expect(s.giveUp() == .init(question: "alerte", correct: false))
        #expect(s.phase == .revealed(.init(point: false, found: false, gaveUp: true)))
    }

    @Test("A whole run: two misses come back at the end, asked another way, without changing the score")
    func wholeRun() {
        var s = exam()
        var progress = Logbook()
        let today = day(2026, 3, 1)
        progress.apply(s.tap("horn", on: tapQ), today: today)
        progress.apply(s.tap("fuel", on: tapQ), today: today)
        s.next()
        progress.apply(s.choose(0, on: choiceQ), today: today)
        s.next()
        s.startWriting()
        s.written = "J'appelle le 112"
        s.haveAnswer()
        s.toggle(0)
        progress.apply(s.validate(on: recallQ), today: today)
        s.next()
        #expect(s.item == .init(question: "feux", isRetry: true, usesReask: true))
        #expect(s.written.isEmpty && s.ticked.isEmpty)
        progress.apply(s.tap("level", on: tapQ), today: today)
        s.next()
        s.haveAnswer()
        s.toggle(0)
        s.toggle(1)
        progress.apply(s.validate(on: recallQ), today: today)
        s.next()
        #expect(s.phase == .finished)
        #expect(s.item == nil)
        #expect(s.score == 1)
        #expect(s.firstPassCount == 3)
        #expect(s.missed == ["feux", "alerte"])
        #expect(progress.cards["feux"]?.box == 0)
        #expect(progress.cards["alerte"]?.box == 0)
        #expect(progress.cards["couleur"]?.box == 1)
    }

    @Test("Parts are named in good French, singular, plural or several")
    func wording() {
        #expect(Wording.this(["l'avertisseur sonore"]) == "C’est l’avertisseur sonore.")
        #expect(Wording.this(["les balais"]) == "Ce sont les balais.")
        #expect(Wording.this(["le coffre", "le feu stop", "le feu de recul"]) == "Ce sont le coffre, le feu stop et le feu de recul.")
        #expect(Wording.this(["les gicleurs"], lead: "Ça") == "Ça, ce sont les gicleurs.")
    }

    @Test("Review asks a missed question the other way")
    func review() {
        let cards = ["feux": Card(due: day(2026, 3, 1), missed: true), "couleur": Card(box: 1, due: day(2026, 3, 1))]
        let s = ExamSession(review: ["feux", "couleur"], cards: cards)
        #expect(s.items.map(\.usesReask) == [true, false])
        #expect(s.scenarioNumber == nil)
    }
}
