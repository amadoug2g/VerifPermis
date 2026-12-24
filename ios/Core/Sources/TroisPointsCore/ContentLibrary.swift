import Foundation

/// The questions and drawings, checked once at launch. A broken scenario is left out, never shown half.
public struct ContentLibrary: Sendable {
    public let questions: [String: Question]
    public let scenarios: [Scenario]
    public let parts: [String: ScenePart]
    public let issues: [String]

    public init(content: Content, parts list: [ScenePart]) {
        var issues: [String] = []
        var parts: [String: ScenePart] = [:]
        for part in list {
            if parts[part.id] != nil { issues.append("part \(part.id): listed twice") }
            for z in part.zones where z.x < 0 || z.y < 0 || z.width <= 0 || z.height <= 0 || z.x + z.width > 1.0001 || z.y + z.height > 1.0001 {
                issues.append("part \(part.id): zone outside the image")
            }
            parts[part.id] = part
        }
        var good: [String: Question] = [:]
        for (key, q) in content.questions.sorted(by: { $0.key < $1.key }) {
            var faults: [String] = []
            if key != q.id { faults.append("key and id differ") }
            switch q.kind {
            case .tap:
                let targets = q.targets ?? []
                if q.scene == nil || targets.isEmpty { faults.append("tap without scene or targets") }
                for t in targets where parts[t]?.scene != q.scene { faults.append("target \(t) is not in scene \(q.scene ?? "?")") }
            case .choice:
                let choices = q.choices ?? []
                if choices.count < 2 || !choices.indices.contains(q.correct ?? -1) { faults.append("choice without a right answer") }
            case .recall:
                let points = q.points ?? []
                if points.isEmpty { faults.append("recall without points") }
                if let need = q.need, need < 1 || need > points.count { faults.append("need out of range") }
                let required = points.contains(where: \.required)
                if q.need != nil && required { faults.append("need and required points together") }
                if q.need == nil && !required && !points.isEmpty { faults.append("neither need nor a required point") }
            }
            if faults.isEmpty { good[key] = q }
            issues += faults.map { "question \(key): \($0)" }
        }
        var scenarios: [Scenario] = []
        var seen = Set<String>()
        for s in content.scenarios {
            if s.number.count != 2 || Int(s.number) == nil { issues.append("scenario \(s.number): bad number") }
            else if !seen.insert(s.number).inserted { issues.append("scenario \(s.number): listed twice") }
            else if s.questions.count != 3 || s.questions.contains(where: { good[$0] == nil }) {
                issues.append("scenario \(s.number): needs three valid questions")
            } else { scenarios.append(s) }
        }
        self.questions = good
        self.scenarios = scenarios.sorted { $0.value < $1.value }
        self.parts = parts
        self.issues = issues
    }

    public static func load(content: Data, scenes: Data) throws -> ContentLibrary {
        let decoder = JSONDecoder()
        return ContentLibrary(content: try decoder.decode(Content.self, from: content),
                              parts: try decoder.decode([ScenePart].self, from: scenes))
    }

    public func scenario(_ number: String) -> Scenario? { scenarios.first { $0.number == number } }

    public func parts(in scene: String) -> [ScenePart] {
        parts.values.filter { $0.scene == scene }.sorted { $0.id < $1.id }
    }
}
