import Foundation

public enum QuestionKind: String, Codable, Sendable { case tap, choice, recall }
public enum Theme: String, Codable, Sendable { case interieur, exterieur, securite, secours }

public struct Point: Codable, Hashable, Sendable {
    public var text: String
    public var required: Bool
    public init(text: String, required: Bool) { self.text = text; self.required = required }
}

public struct Question: Codable, Hashable, Sendable, Identifiable {
    public var id: String
    public var kind: QuestionKind
    public var theme: Theme
    public var ask: String
    public var reask: String
    public var answer: String
    public var why: String
    public var scene: String?
    public var targets: [String]?
    public var choices: [String]?
    public var correct: Int?
    public var points: [Point]?
    public var need: Int?
    public var note: String?

    public init(id: String, kind: QuestionKind, theme: Theme, ask: String, reask: String, answer: String, why: String,
                scene: String? = nil, targets: [String]? = nil, choices: [String]? = nil, correct: Int? = nil,
                points: [Point]? = nil, need: Int? = nil, note: String? = nil) {
        self.id = id; self.kind = kind; self.theme = theme; self.ask = ask; self.reask = reask
        self.answer = answer; self.why = why; self.scene = scene; self.targets = targets
        self.choices = choices; self.correct = correct; self.points = points; self.need = need; self.note = note
    }
}

public struct Scenario: Codable, Hashable, Sendable, Identifiable {
    public var number: String
    public var questions: [String]
    public var id: String { number }
    public var value: Int { Int(number) ?? 0 }
    public init(number: String, questions: [String]) { self.number = number; self.questions = questions }
}

public struct Content: Codable, Sendable {
    public var version: Int
    public var questions: [String: Question]
    public var scenarios: [Scenario]
    public init(version: Int, questions: [String: Question], scenarios: [Scenario]) {
        self.version = version; self.questions = questions; self.scenarios = scenarios
    }
}

/// A rectangle in fractions of the scene image: x, y, width, height between 0 and 1.
public struct Zone: Hashable, Sendable {
    public var x, y, width, height: Double
    public init(_ x: Double, _ y: Double, _ width: Double, _ height: Double) {
        self.x = x; self.y = y; self.width = width; self.height = height
    }
}

extension Zone: Codable {
    public init(from decoder: any Decoder) throws {
        var list = try decoder.unkeyedContainer()
        self.init(try list.decode(Double.self), try list.decode(Double.self),
                  try list.decode(Double.self), try list.decode(Double.self))
    }
    public func encode(to encoder: any Encoder) throws {
        var list = encoder.unkeyedContainer()
        for v in [x, y, width, height] { try list.encode(v) }
    }
}

public struct ScenePart: Codable, Hashable, Sendable, Identifiable {
    public var id: String
    public var scene: String
    public var name: String
    public var role: String
    public var look: String
    public var frame: Zone
    public var corner: Double
    public var mirrors: Zone?
    public var zones: [Zone] { [frame] + (mirrors.map { [$0] } ?? []) }
    public init(id: String, scene: String, name: String, role: String, look: String, frame: Zone, corner: Double, mirrors: Zone? = nil) {
        self.id = id; self.scene = scene; self.name = name; self.role = role; self.look = look
        self.frame = frame; self.corner = corner; self.mirrors = mirrors
    }
}

/// French wording around part names, which carry their article ("le klaxon", "les balais").
public enum Wording {
    /// Typographic apostrophes, whatever the data used.
    public static func tidy(_ text: String) -> String { text.replacingOccurrences(of: "'", with: "\u{2019}") }

    /// "C’est le klaxon", "Ce sont les balais", "Ce sont le coffre, le feu stop et le feu de recul".
    public static func this(_ names: [String], lead: String = "C") -> String {
        let plural = names.count > 1 || names.first?.hasPrefix("les ") == true
        let list = names.count > 1 ? names.dropLast().joined(separator: ", ") + " et " + names[names.count - 1] : names.first ?? ""
        let start = lead == "C" ? (plural ? "Ce sont " : "C\u{2019}est ") : (plural ? "Ça, ce sont " : "Ça, c\u{2019}est ")
        return tidy(start + list + ".")
    }
}
