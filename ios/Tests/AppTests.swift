import Foundation
import Testing
import TroisPointsCore
@testable import TroisPoints

@MainActor
@Suite("App")
struct AppTests {
    let library = AppModel.bundledLibrary()

    func model(seed: String? = nil) -> (AppModel, ProgressStore) {
        let store = ProgressStore(url: FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).json"))
        let clock = AppClock.fixed(Date(timeIntervalSince1970: 1_772_359_200), calendar: .current)
        if let seed { try? store.save(Seed.progress(seed, library: library, today: clock.today)) }
        return (AppModel(library: library, store: store, clock: clock, still: true), store)
    }

    @Test("The content shipped in the app is consistent")
    func bundled() {
        #expect(!library.scenarios.isEmpty)
        #expect(library.issues.isEmpty, "\(library.issues.joined(separator: "\n"))")
    }

    @Test("Every drawing a question points at is in the bundle, once the drawings are there")
    func drawings() {
        let folder = Bundle.main.url(forResource: "scenes", withExtension: nil)
        let present = folder.flatMap { try? FileManager.default.contentsOfDirectory(atPath: $0.path) } ?? []
        guard !present.isEmpty else { return }
        let wanted = Set(library.questions.values.compactMap(\.scene))
        for scene in wanted.sorted() {
            #expect(SceneImages.image(scene) != nil, "missing drawing: \(scene)")
        }
    }

    @Test("Launching sets the counter on the scenario and saves the session before anything moves")
    func launch() throws {
        let (model, store) = model()
        #expect(model.prepareExam())
        let number = try #require(model.session?.scenarioNumber)
        #expect(String(format: "%06d", model.progress.odometer).hasSuffix(number))
        #expect(store.load().progress.session == model.session)
        #expect(!model.inSession)
    }

    @Test("Stopping keeps the session, and a new launch of the app does not force it open")
    func pause() {
        let (model, store) = model()
        _ = model.prepareExam()
        model.inSession = true
        model.leave()
        let again = AppModel(library: library, store: store, clock: model.clock)
        #expect(again.session != nil)
        #expect(!again.inSession)
        again.resume()
        #expect(again.inSession)
    }

    @Test("Closing the app during a question brings the same question back")
    func interrupted() {
        let (model, store) = model()
        _ = model.prepareExam()
        model.inSession = true
        let question = model.question
        let again = AppModel(library: library, store: store, clock: model.clock)
        #expect(again.inSession)
        #expect(again.question == question)
    }

    @Test("Reset forgets the answers but not that the app was opened")
    func reset() {
        let (model, _) = model(seed: "mid")
        #expect(model.readiness > 0)
        model.reset()
        #expect(model.readiness == 0)
        #expect(model.progress.onboarded)
        #expect(model.progress.preferences.exam == nil)
    }

    @Test("The counter rolls forward only and lands on the reading")
    func reels() {
        var reels = Reels(48_501)
        let before = reels.values
        reels.roll(to: 48_607)
        #expect(zip(before, reels.values).allSatisfy { $1 >= $0 })
        #expect(reels.values.map { Int($0) % 10 } == [0, 4, 8, 6, 0, 7])
    }
}
