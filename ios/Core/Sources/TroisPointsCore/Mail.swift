import Foundation

/// A message the learner reads and sends. The app sends nothing by itself.
public struct Mail: Hashable, Sendable, Identifiable {
    public var subject: String
    public var body: String
    public var id: String { subject + body }

    /// The public address of /aide: the same as CONTACT in site.config.mjs, checked by a test.
    public static let contact = "amadoug.uk@gmail.com"

    public init(subject: String, body: String) { self.subject = subject; self.body = body }

    public var url: URL? {
        var parts = URLComponents()
        parts.scheme = "mailto"
        parts.path = Mail.contact
        parts.queryItems = [URLQueryItem(name: "subject", value: subject), URLQueryItem(name: "body", value: body)]
        return parts.url
    }

    /// Everything needed to write the mail by hand.
    public var text: String { "À : \(Mail.contact)\nObjet : \(subject)\n\n\(body)" }

    /// About a question. It takes no progress at all, so it cannot carry any: both wordings are
    /// quoted, whichever was on screen.
    public static func problem(_ question: Question, scenario: Scenario?, version: String, build: String, system: String) -> Mail {
        let position = scenario.flatMap { $0.questions.firstIndex(of: question.id) }.map { $0 + 1 }
        let place = [scenario.map { "scénario \($0.number)" }, position.map { "question \($0)" }]
            .compactMap { $0 }.joined(separator: ", ")
        let body = """
        Message :



        ----
        Question : \(question.ask)
        Autre formulation : \(question.reask)
        Identifiant : \(question.id)
        Application : \(version) (\(build))
        iOS : \(system)
        """
        return Mail(subject: "Signalement : \(place.isEmpty ? question.id : place)", body: body)
    }

    public static func result(score: Int, figures: ExamSnapshot?, scenarios total: Int) -> Mail {
        let ready = figures.map { "\($0.readiness)\u{00A0}%" } ?? "non enregistrée"
        let done = figures.map { "\($0.scenarios) sur \(total)" } ?? "non enregistrés"
        let body = """
        Résultat aux vérifications : \(score) sur 3
        Préparation le jour de l’examen : \(ready)
        Scénarios faits : \(done)

        Un commentaire, par exemple sur une question qui a surpris :


        """
        return Mail(subject: "Résultat aux vérifications : \(score) sur 3", body: body)
    }
}
