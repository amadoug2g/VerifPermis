import Foundation

/// One run of questions: the three of a scenario, or the ones due for review.
/// Every step is saved, so a session picks up exactly where it was left.
public struct ExamSession: Codable, Hashable, Sendable {
    public enum Kind: Codable, Hashable, Sendable {
        case exam(scenario: String)
        case review
    }

    public struct Item: Codable, Hashable, Sendable {
        public var question: String
        /// Asked again at the end because it was missed. It no longer counts.
        public var isRetry: Bool
        /// Ask it the other way round.
        public var usesReask: Bool
    }

    public enum Phase: Codable, Hashable, Sendable {
        case asking
        /// A wrong part was touched, one more try.
        case secondTry(touched: String)
        case writing
        case comparing
        case revealed(Outcome)
        case finished
    }

    public struct Outcome: Codable, Hashable, Sendable {
        public var point: Bool
        /// Found on the second try: no point, but it was found.
        public var found: Bool
        public var touched: String?
        public var choice: Int?
        public var gaveUp: Bool
        public init(point: Bool, found: Bool, touched: String? = nil, choice: Int? = nil, gaveUp: Bool = false) {
            self.point = point; self.found = found; self.touched = touched; self.choice = choice; self.gaveUp = gaveUp
        }
    }

    /// What the progress store must learn from an answer.
    public struct Grade: Equatable, Sendable {
        public var question: String
        public var correct: Bool
        public init(question: String, correct: Bool) { self.question = question; self.correct = correct }
    }

    public var kind: Kind
    public var items: [Item]
    public var index = 0
    public var phase = Phase.asking
    /// Points won by the first pass, keyed by position.
    public var won: [Int: Bool] = [:]
    public var written = ""
    public var ticked: Set<Int> = []
    public var saidFalse = false
    /// Left with "Arrêter": kept, but not reopened by itself.
    public var paused = false

    public init(exam scenario: Scenario) {
        kind = .exam(scenario: scenario.number)
        items = scenario.questions.map { Item(question: $0, isRetry: false, usesReask: false) }
    }

    public init(review questions: [String], cards: [String: Card]) {
        kind = .review
        items = questions.map { Item(question: $0, isRetry: false, usesReask: cards[$0]?.missed ?? false) }
    }

    public var item: Item? { items.indices.contains(index) && phase != .finished ? items[index] : nil }
    public var firstPassCount: Int { items.filter { !$0.isRetry }.count }
    public var score: Int { won.values.filter { $0 }.count }
    public var missed: [String] { items.indices.filter { won[$0] == false }.map { items[$0].question } }
    public var scenarioNumber: String? { if case .exam(let n) = kind { n } else { nil } }

    // MARK: answers

    public mutating func tap(_ part: String, on q: Question) -> Grade? {
        guard q.kind == .tap, item?.question == q.id else { return nil }
        let right = q.targets?.contains(part) ?? false
        switch phase {
        case .asking:
            if right { return settle(Outcome(point: true, found: true, touched: part)) }
            phase = .secondTry(touched: part)
            return mark(false)
        case .secondTry(let first):
            guard part != first else { return nil }
            phase = .revealed(Outcome(point: false, found: right, touched: part))
            return nil
        default:
            return nil
        }
    }

    public mutating func choose(_ choice: Int, on q: Question) -> Grade? {
        guard q.kind == .choice, phase == .asking, item?.question == q.id, q.choices?.indices.contains(choice) == true else { return nil }
        let right = choice == q.correct
        return settle(Outcome(point: right, found: right, choice: choice))
    }

    public mutating func startWriting() { if phase == .asking { phase = .writing } }
    public mutating func haveAnswer() { if phase == .asking || phase == .writing { phase = .comparing } }

    public mutating func giveUp() -> Grade? {
        guard phase == .asking || phase == .writing else { return nil }
        return settle(Outcome(point: false, found: false, gaveUp: true))
    }

    public mutating func toggle(_ point: Int) {
        guard phase == .comparing else { return }
        if ticked.remove(point) == nil { ticked.insert(point) }
    }

    /// The point rule: every required point ticked, or enough of them when the question asks for some among many.
    public static func earns(_ q: Question, ticked: Set<Int>, saidFalse: Bool) -> Bool {
        guard !saidFalse, let points = q.points, !points.isEmpty else { return false }
        if let need = q.need { return ticked.filter { points.indices.contains($0) }.count >= need }
        let required = points.indices.filter { points[$0].required }
        return (required.isEmpty ? Array(points.indices) : required).allSatisfy(ticked.contains)
    }

    public mutating func validate(on q: Question) -> Grade? {
        guard q.kind == .recall, phase == .comparing, item?.question == q.id else { return nil }
        let right = Self.earns(q, ticked: ticked, saidFalse: saidFalse)
        return settle(Outcome(point: right, found: right))
    }

    public mutating func next() {
        guard case .revealed = phase else { return }
        index += 1
        written = ""
        ticked = []
        saidFalse = false
        phase = index < items.count ? .asking : .finished
    }

    // MARK: inside

    private mutating func settle(_ outcome: Outcome) -> Grade? {
        phase = .revealed(outcome)
        return mark(outcome.point)
    }

    /// Scores the question once. A retry is practice: it changes neither the score nor the schedule.
    private mutating func mark(_ right: Bool) -> Grade? {
        let current = items[index]
        guard !current.isRetry else { return nil }
        won[index] = right
        if !right { items.append(Item(question: current.question, isRetry: true, usesReask: true)) }
        return Grade(question: current.question, correct: right)
    }
}
