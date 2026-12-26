import Foundation
import Testing
@testable import TroisPointsCore

@Suite("The exam and the mails")
struct ExamTests {
    var utc: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(secondsFromGMT: 0)!
        return c
    }

    func instant(_ day: Day, hour: Int) -> Date { Date(timeIntervalSince1970: Double(day.number) * 86_400 + Double(hour) * 3_600) }

    let exam = day(2026, 3, 10)

    func logbook() -> Logbook {
        var p = Logbook()
        p.preferences.exam = exam
        return p
    }

    @Test("The figures are those of the exam day, whenever they are read")
    func snapshot() {
        let scenarios = sample().scenarios
        var p = logbook()
        p.cards["feux"] = Card(due: exam, goodDays: [exam - 5, exam - 3])
        p.played = ["01": 1]
        p.stamp(scenarios, today: exam - 3)
        p.cards["couleur"] = Card(due: exam, goodDays: [exam - 1, exam])
        p.stamp(scenarios, today: exam)
        let onTheDay = Readiness.percent(scenarios, cards: p.cards)
        #expect(p.examDayFigures == ExamSnapshot(exam: exam, readiness: onTheDay, scenarios: 1))
        // Work done afterwards changes the readiness, not the record.
        p.cards["alerte"] = Card(due: exam, goodDays: [exam + 1, exam + 2])
        p.played["02"] = 1
        p.stamp(scenarios, today: exam + 2)
        #expect(Readiness.percent(scenarios, cards: p.cards) > onTheDay)
        #expect(p.examDayFigures?.readiness == onTheDay)
        #expect(p.examDayFigures?.scenarios == 1)
        // Another date is another exam.
        p.preferences.exam = exam + 30
        #expect(p.examDayFigures == nil)
        p.stamp(scenarios, today: exam + 2)
        #expect(p.examDayFigures?.exam == exam + 30)
    }

    @Test("A date that passed before build 2 has no figures, rather than today's")
    func noFigures() {
        var p = logbook()
        p.stamp(sample().scenarios, today: exam + 1)
        #expect(p.examDayFigures == nil)
    }

    @Test("The question comes the day after, once per exam date")
    func asks() {
        var p = logbook()
        #expect(!p.asksResult(today: exam - 1))
        #expect(!p.asksResult(today: exam))
        #expect(p.asksResult(today: exam + 1))
        p.answerExam(2)
        #expect(!p.asksResult(today: exam + 1))
        #expect(p.examAnswer?.score == 2)
        p.answerExam(9)
        #expect(p.examAnswer?.score == 3)
        p.answerExam(nil)
        #expect(!p.asksResult(today: exam + 100))
        #expect(p.examAnswer?.score == nil)
        p.preferences.exam = exam + 30
        #expect(p.examAnswer == nil)
        #expect(!p.asksResult(today: exam + 1))
        #expect(p.asksResult(today: exam + 31))
        p.preferences.exam = nil
        #expect(!p.asksResult(today: exam + 31))
    }

    @Test("One notice the evening after, at the reminder's hour, only while the reminder is on")
    func notice() {
        var p = logbook()
        #expect(p.resultNotice(now: instant(exam - 3, hour: 9), calendar: utc) == nil)
        p.preferences.reminder = true
        p.preferences.reminderMinute = 19 * 60 + 15
        let parts = p.resultNotice(now: instant(exam - 3, hour: 9), calendar: utc)
        #expect(parts?.year == 2026)
        #expect(parts?.month == 3)
        #expect(parts?.day == 11)
        #expect(parts?.hour == 19)
        #expect(parts?.minute == 15)
        #expect(p.resultNotice(now: instant(exam + 1, hour: 18), calendar: utc) != nil)
        #expect(p.resultNotice(now: instant(exam + 1, hour: 20), calendar: utc) == nil)
        p.answerExam(1)
        #expect(p.resultNotice(now: instant(exam - 3, hour: 9), calendar: utc) == nil)
        p.result = nil
        p.preferences.exam = nil
        #expect(p.resultNotice(now: instant(exam - 3, hour: 9), calendar: utc) == nil)
    }

    @Test("A problem report quotes the question and the versions, and nothing about the learner")
    func problem() {
        let scenario = sample().scenarios[0]
        let mail = Mail.problem(tapQ, scenario: scenario, version: "1.0", build: "2", system: "26.1")
        #expect(mail.subject == "Signalement : scénario 01, question 1")
        for expected in ["Message :", tapQ.ask, tapQ.reask, "Identifiant : feux", "Application : 1.0 (2)", "iOS : 26.1"] {
            #expect(mail.body.contains(expected))
        }
        // The whole body, so that nothing else can slip in.
        #expect(mail.body == "Message :\n\n\n\n----\nQuestion : \(tapQ.ask)\nAutre formulation : \(tapQ.reask)\nIdentifiant : feux\nApplication : 1.0 (2)\niOS : 26.1")
        #expect(mail.text.hasPrefix("À : \(Mail.contact)\nObjet : "))
        #expect(mail.url?.scheme == "mailto")
        #expect(mail.url?.absoluteString.contains(Mail.contact) == true)
        #expect(Mail.problem(tapQ, scenario: nil, version: "1.0", build: "2", system: "26").subject == "Signalement : feux")
    }

    @Test("The result mail shows the score and the two figures of the exam day")
    func resultMail() {
        let mail = Mail.result(score: 2, figures: ExamSnapshot(exam: exam, readiness: 65, scenarios: 74), scenarios: 100)
        #expect(mail.subject == "Résultat aux vérifications : 2 sur 3")
        #expect(mail.body.hasPrefix("Résultat aux vérifications : 2 sur 3\nPréparation le jour de l’examen : 65\u{00A0}%\nScénarios faits : 74 sur 100\n"))
        #expect(mail.body.contains("Un commentaire"))
        let bare = Mail.result(score: 0, figures: nil, scenarios: 100)
        #expect(bare.body.contains("Préparation le jour de l’examen : non enregistrée"))
        #expect(bare.body.contains("Scénarios faits : non enregistrés"))
    }

    /// A file exactly as build 1 wrote it: the same encoder, sorted keys, none of the new fields.
    static let buildOne = #"{"cards":{"feux":{"box":2,"due":{"number":20520},"goodDays":[{"number":20512},{"number":20515}],"missed":false}},"lastScenario":"01","lastSweep":{"number":20515},"odometer":48301,"onboarded":true,"played":{"01":2},"preferences":{"exam":{"number":20530},"haptics":false,"reminder":true,"reminderMinute":1170},"session":{"index":1,"items":[{"isRetry":false,"question":"feux","usesReask":false},{"isRetry":false,"question":"couleur","usesReask":false}],"kind":{"exam":{"scenario":"01"}},"paused":true,"phase":{"asking":{}},"saidFalse":false,"ticked":[],"won":{"0":true},"written":""},"version":1}"#

    @Test("A file written by build 1 loads without loss")
    func migration() throws {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).json")
        try Data(Self.buildOne.utf8).write(to: url)
        let store = ProgressStore(url: url)
        let loaded = store.load()
        #expect(loaded.movedAside == nil)
        let p = loaded.progress
        #expect(p.cards["feux"]?.goodDays.count == 2)
        #expect(p.played == ["01": 2])
        #expect(p.preferences.exam == Day(number: 20_530))
        #expect(p.preferences.reminderMinute == 1170)
        #expect(!p.preferences.haptics)
        #expect(p.session?.won == [0: true])
        #expect(p.atExam == nil && p.result == nil)
        // Written back, it is the same file to the byte: the sample really is what build 1 wrote.
        try store.save(p)
        #expect(try String(contentsOf: url, encoding: .utf8) == Self.buildOne)
    }
}
