import MessageUI
import SwiftUI
import TroisPointsCore
import UIKit

/// Under an answer, never under a question still open. Quiet, and apart from "Continuer".
struct ReportLink: View {
    @Environment(AppModel.self) private var model
    let question: Question
    var scenario: String?
    @State private var mail: Mail?

    var body: some View {
        Button { mail = draft } label: {
            Label("Signaler un problème", systemImage: "exclamationmark.bubble")
                .font(.footnote)
        }
        .buttonStyle(BareButton())
        .accessibilityIdentifier("report")
        .sheet(item: $mail) { MailSheet(mail: $0) }
        .task {
            guard model.debugScreen == "exam-report" else { return }
            try? await Task.sleep(for: .milliseconds(700))
            mail = draft
        }
    }

    private var draft: Mail {
        model.problemMail(question, scenario: scenario, system: UIDevice.current.systemVersion)
    }
}

/// The system's own composer when it can be used. Otherwise the address and the text, to copy.
struct MailSheet: View {
    @Environment(AppModel.self) private var model
    let mail: Mail

    var body: some View {
        if model.canSendMail() {
            Composer(mail: mail).ignoresSafeArea()
        } else {
            MailByHand(mail: mail)
                .foregroundStyle(Color.panelText)
                .presentationBackground(Color.asphalt)
                .presentationDragIndicator(.visible)
        }
    }
}

private struct MailByHand: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.openURL) private var openURL
    let mail: Mail
    @State private var copied: String?
    @State private var nothingOpened = false

    var body: some View {
        Page { _ in
            Text("Envoyer par mail")
                .font(.title2.weight(.bold))
                .padding(.top, 24)
                .accessibilityAddTraits(.isHeader)
                .accessibilityIdentifier("mail-by-hand")
            Text("Aucun compte n’est réglé dans l’app Mail. Envoie le message depuis la messagerie de ton choix, à cette adresse :")
                .foregroundStyle(Color.softText)
            Text(Mail.contact)
                .font(.headline)
                .lineLimit(1)
                .minimumScaleFactor(0.5)
                .textSelection(.enabled)
            Button(copied == "address" ? "Adresse copiée" : "Copier l’adresse") { copy(Mail.contact, as: "address") }
                .buttonStyle(BareButton())
                .accessibilityIdentifier("copy-address")
            Button("Ouvrir la messagerie") {
                guard let url = mail.url else { return }
                openURL(url) { accepted in nothingOpened = !accepted }
            }
            .buttonStyle(BareButton())
            .accessibilityIdentifier("open-mail")
            if nothingOpened {
                Text("Aucune messagerie trouvée sur cet iPhone. Le message se copie avec le bouton en bas.")
                    .foregroundStyle(Color.lampAmber)
            }
            Hairline()
            VStack(alignment: .leading, spacing: 8) {
                Text(mail.subject).font(.subheadline.weight(.semibold))
                Text(mail.body.trimmingCharacters(in: .whitespacesAndNewlines))
                    .font(.footnote)
                    .foregroundStyle(Color.softText)
                    .textSelection(.enabled)
            }
        } actions: {
            Button(copied == "message" ? "Message copié" : "Copier le message") { copy(mail.text, as: "message") }
                .buttonStyle(ActionButton())
                .accessibilityIdentifier("copy-message")
        } secondary: {
            Button("Fermer") { dismiss() }
                .buttonStyle(BareButton())
                .accessibilityIdentifier("close-mail")
        }
    }

    private func copy(_ text: String, as what: String) {
        UIPasteboard.general.string = text
        copied = what
    }
}

private struct Composer: UIViewControllerRepresentable {
    @Environment(\.dismiss) private var dismiss
    let mail: Mail

    func makeCoordinator() -> Coordinator { Coordinator { dismiss() } }

    func makeUIViewController(context: Context) -> MFMailComposeViewController {
        let composer = MFMailComposeViewController()
        composer.mailComposeDelegate = context.coordinator
        composer.setToRecipients([Mail.contact])
        composer.setSubject(mail.subject)
        composer.setMessageBody(mail.body, isHTML: false)
        return composer
    }

    func updateUIViewController(_ controller: MFMailComposeViewController, context: Context) {}

    @MainActor final class Coordinator: NSObject, @preconcurrency MFMailComposeViewControllerDelegate {
        private let done: @MainActor () -> Void
        init(done: @escaping @MainActor () -> Void) { self.done = done }

        func mailComposeController(_ controller: MFMailComposeViewController, didFinishWith result: MFMailComposeResult, error: (any Error)?) {
            done()
        }
    }
}
