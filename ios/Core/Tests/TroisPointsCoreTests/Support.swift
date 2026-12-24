import Foundation
@testable import TroisPointsCore

var paris: Calendar {
    var c = Calendar(identifier: .gregorian)
    c.timeZone = TimeZone(identifier: "Europe/Paris")!
    return c
}

func date(_ y: Int, _ m: Int, _ d: Int, _ h: Int = 12, _ min: Int = 0) -> Date {
    paris.date(from: DateComponents(year: y, month: m, day: d, hour: h, minute: min))!
}

func day(_ y: Int, _ m: Int, _ d: Int) -> Day { Day(date(y, m, d), calendar: paris) }

let tapQ = Question(id: "feux", kind: .tap, theme: .interieur, ask: "Montrez la commande.", reask: "Où la règles-tu ?",
                    answer: "À gauche du volant.", why: "Pour ne pas éblouir.", scene: "poste", targets: ["level"])
let choiceQ = Question(id: "couleur", kind: .choice, theme: .interieur, ask: "Quelle couleur ?", reask: "De quelle couleur ?",
                       answer: "Rouge.", why: "Rouge veut dire arrêt.", choices: ["Rouge", "Orange"], correct: 0)
let recallQ = Question(id: "alerte", kind: .recall, theme: .secours, ask: "Que dire ?", reask: "Tu appelles : que dis-tu ?",
                       answer: "Le lieu, les victimes.", why: "Les secours doivent te trouver.",
                       points: [Point(text: "Le lieu", required: true), Point(text: "Les victimes", required: true), Point(text: "Ton nom", required: false)])
let severalQ = Question(id: "numeros", kind: .recall, theme: .secours, ask: "Citez deux numéros.", reask: "Deux numéros ?",
                        answer: "15, 17, 18, 112.", why: "Ils sont gratuits.",
                        points: ["15", "17", "18", "112"].map { Point(text: $0, required: false) }, need: 2)

let parts = [
    ScenePart(id: "level", scene: "poste", name: "la molette", role: "Elle baisse les feux.", look: "Molette", frame: Zone(0.1, 0.1, 0.2, 0.2), corner: 0.2),
    ScenePart(id: "horn", scene: "poste", name: "le klaxon", role: "Il signale.", look: "Centre du volant", frame: Zone(0.4, 0.4, 0.2, 0.2), corner: 1),
    ScenePart(id: "fuel", scene: "poste", name: "la jauge", role: "Elle indique.", look: "Cadran", frame: Zone(0.7, 0.1, 0.2, 0.2), corner: 1),
]

func sample(_ scenarios: [Scenario] = [Scenario(number: "01", questions: ["feux", "couleur", "alerte"]),
                                       Scenario(number: "02", questions: ["feux", "numeros", "alerte"])]) -> ContentLibrary {
    let all = [tapQ, choiceQ, recallQ, severalQ]
    return ContentLibrary(content: Content(version: 1, questions: Dictionary(uniqueKeysWithValues: all.map { ($0.id, $0) }), scenarios: scenarios), parts: parts)
}

struct Seeded: RandomNumberGenerator {
    var state: UInt64
    mutating func next() -> UInt64 {
        state &+= 0x9E37_79B9_7F4A_7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
        z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
        return z ^ (z >> 31)
    }
}
