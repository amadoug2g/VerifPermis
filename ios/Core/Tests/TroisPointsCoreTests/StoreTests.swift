import Foundation
import Testing
@testable import TroisPointsCore

@Suite("Content and saved progress")
struct StoreTests {
    func folder() throws -> URL {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        return url
    }

    @Test("The content files of the contract decode, zones and mirrors included")
    func decode() throws {
        let content = """
        {"version":1,"questions":{"a":{"id":"a","kind":"tap","theme":"exterieur","ask":"A","reask":"B","answer":"C","why":"D","scene":"avant","targets":["headlamp"]}},
         "scenarios":[{"number":"01","questions":["a","a","a"]}]}
        """
        let scenes = """
        [{"id":"headlamp","scene":"avant","name":"le phare","role":"Il éclaire.","look":"Optique","frame":[0.1,0.2,0.2,0.1],"corner":0.5,"mirrors":[0.7,0.2,0.2,0.1]}]
        """
        let library = try ContentLibrary.load(content: Data(content.utf8), scenes: Data(scenes.utf8))
        #expect(library.issues.isEmpty)
        #expect(library.parts["headlamp"]?.zones.count == 2)
        #expect(library.scenario("01") != nil)
    }

    @Test("A broken question takes its scenario with it and is reported")
    func validation() {
        var bad = choiceQ
        bad.correct = 4
        let content = Content(version: 1, questions: ["feux": tapQ, "couleur": bad, "alerte": recallQ],
                              scenarios: [Scenario(number: "01", questions: ["feux", "couleur", "alerte"]),
                                          Scenario(number: "02", questions: ["feux", "alerte", "alerte"])])
        let library = ContentLibrary(content: content, parts: parts)
        #expect(library.scenarios.map(\.number) == ["02"])
        #expect(library.issues.count == 2)
    }

    @Test("A recall question states either required points or a number to reach, not both")
    func needOrRequired() {
        var mixed = recallQ
        mixed.need = 1
        var empty = severalQ
        empty.need = nil
        for q in [mixed, empty] {
            let library = ContentLibrary(content: Content(version: 1, questions: [q.id: q], scenarios: []), parts: [])
            #expect(library.questions.isEmpty)
            #expect(library.issues.count == 1)
        }
    }

    @Test("A session left in the middle comes back at the same question")
    func resume() throws {
        let store = ProgressStore(url: try folder().appendingPathComponent("progress.json"))
        var progress = store.load().progress
        var session = ExamSession(exam: sample().scenarios[0])
        progress.apply(session.tap("level", on: tapQ), today: day(2026, 3, 1))
        session.next()
        _ = session.choose(0, on: choiceQ)
        session.next()
        session.startWriting()
        session.written = "Le lieu"
        progress.session = session
        try store.save(progress)
        let again = store.load().progress
        #expect(again.session == session)
        #expect(again.session?.item?.question == "alerte")
        #expect(again.session?.phase == .writing)
        #expect(again.cards == progress.cards)
    }

    @Test("A file that cannot be read is moved aside, never overwritten", arguments: ["{not json", #"{"version":99}"#])
    func unreadable(text: String) throws {
        let dir = try folder()
        let store = ProgressStore(url: dir.appendingPathComponent("progress.json"))
        try Data(text.utf8).write(to: store.url)
        let loaded = store.load(now: date(2026, 3, 1))
        let aside = try #require(loaded.movedAside)
        #expect(loaded.progress == Logbook())
        #expect(try String(contentsOf: aside, encoding: .utf8) == text)
        #expect(!FileManager.default.fileExists(atPath: store.url.path))
        try store.save(loaded.progress)
        #expect(try String(contentsOf: aside, encoding: .utf8) == text)
    }

    @Test("The counter prefers a scenario never played, inside the chosen range")
    func pick() {
        var progress = Logbook()
        progress.played = ["01": 1]
        var random = Seeded(state: 7)
        #expect(progress.pickScenario(from: sample(), using: &random)?.number == "02")
        #expect(progress.pickScenario(from: sample(), in: 1...1, using: &random)?.number == "01")
        #expect(progress.pickScenario(from: sample(), in: 50...60, using: &random) == nil)
    }

    @Test("A session that points at vanished content is dropped")
    func dropped() {
        var progress = Logbook()
        progress.session = ExamSession(review: ["gone"], cards: [:])
        progress.drop(missingFrom: sample())
        #expect(progress.session == nil)
    }
}
