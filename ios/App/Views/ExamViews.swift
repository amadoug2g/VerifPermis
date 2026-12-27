import SwiftUI
import TroisPointsCore

/// The two things to say about an exam that has taken place.
enum ExamSheet: String, Identifiable {
    case result, newDate
    var id: String { rawValue }
}

/// On the dashboard from the day after the exam. It blocks nothing.
struct ResultCard: View {
    @Environment(AppModel.self) private var model
    @Binding var sheet: ExamSheet?

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Combien de points sur 3 aux vérifications ?")
                .font(.headline)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityAddTraits(.isHeader)
                .accessibilityIdentifier("result-card")
            ScoreButtons { score in
                model.answerExam(score)
                sheet = .result
            }
            ViewThatFits(in: .horizontal) {
                HStack {
                    postpone
                    Spacer(minLength: 16)
                    dismissal
                }
                VStack(alignment: .leading, spacing: 0) {
                    postpone
                    dismissal
                }
            }
            .font(.subheadline)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.surface, in: .rect(cornerRadius: 18, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous).strokeBorder(Color.hairline))
        .dynamicTypeSize(...DynamicTypeSize.accessibility2)
    }

    private var postpone: some View {
        Button("Examen reporté") { sheet = .newDate }
            .buttonStyle(BareButton())
            .accessibilityIdentifier("postponed")
    }

    private var dismissal: some View {
        Button("Ne plus demander") { model.answerExam(nil) }
            .buttonStyle(BareButton())
            .accessibilityIdentifier("never-ask")
    }
}

private struct ScoreButtons: View {
    var chosen: Int? = nil
    let choose: (Int) -> Void

    var body: some View {
        HStack(spacing: 10) {
            ForEach(0...3, id: \.self) { score in
                Button { choose(score) } label: {
                    Text("\(score)").font(.title2.weight(.bold).monospacedDigit())
                }
                .buttonStyle(QuietButton())
                .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .strokeBorder(Color.panelText, lineWidth: chosen == score ? 2 : 0))
                .accessibilityLabel("\(score) sur 3")
                .accessibilityAddTraits(chosen == score ? .isSelected : [])
                .accessibilityIdentifier("score-\(score)")
            }
        }
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
    }
}

struct ExamSheetView: View {
    let sheet: ExamSheet

    var body: some View {
        Group {
            switch sheet {
            case .result: ScoreSheet()
            case .newDate: NewDateSheet()
            }
        }
        .foregroundStyle(Color.panelText)
        .presentationBackground(Color.asphalt)
        .presentationDragIndicator(.visible)
    }
}

/// The score, one sentence about it, and the offer to send it.
private struct ScoreSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var changing = false
    @State private var mail: Mail?

    private var score: Int? { changing ? nil : model.progress.examAnswer?.score }

    static func message(_ score: Int) -> String {
        switch score {
        case 3: "Les trois points sont pris."
        case 2: "Deux points pris sur les trois."
        case 1: "Un point pris. En cas de nouvel examen, les scénarios restent là."
        default: "Pas de point aux vérifications cette fois. En cas de nouvel examen, les scénarios restent là."
        }
    }

    var body: some View {
        Page(top: score ?? -1) { _ in
            if let score {
                Text("\(score) sur 3")
                    .font(.largeTitle.weight(.bold).monospacedDigit())
                    .padding(.top, 24)
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityIdentifier("result-score")
                Text(Self.message(score)).font(.title3)
                Hairline()
                Text("Ce résultat montre si l’app prépare vraiment à l’examen.")
                    .foregroundStyle(Color.softText)
                Button("Modifier le résultat") { changing = true }
                    .buttonStyle(BareButton())
                    .font(.subheadline)
                    .accessibilityIdentifier("change-result")
            } else {
                Text("Combien de points sur 3 aux vérifications ?")
                    .font(.title2.weight(.bold))
                    .padding(.top, 24)
                    .accessibilityAddTraits(.isHeader)
                ScoreButtons(chosen: model.progress.examAnswer?.score) { score in
                    model.answerExam(score)
                    changing = false
                }
            }
        } actions: {
            if let score {
                Button("Envoyer mon résultat") { mail = model.resultMail(score: score) }
                    .buttonStyle(ActionButton())
                    .accessibilityIdentifier("send-result")
            }
        } secondary: {
            Button("Fermer") { dismiss() }
                .buttonStyle(BareButton())
                .accessibilityIdentifier("close-result")
        }
        .sheet(item: $mail) { MailSheet(mail: $0) }
        .task {
            guard model.debugScreen?.hasSuffix("-mail") == true, let score else { return }
            try? await Task.sleep(for: .milliseconds(700))
            mail = model.resultMail(score: score)
        }
    }
}

private struct NewDateSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var date = Date()

    var body: some View {
        Page { _ in
            Text("Nouvelle date d’examen")
                .font(.title2.weight(.bold))
                .padding(.top, 24)
                .accessibilityAddTraits(.isHeader)
            DatePicker("Date de l’examen", selection: $date, in: model.clock.now()..., displayedComponents: .date)
                .datePickerStyle(.graphical)
                .environment(\.locale, Locale(identifier: "fr_FR"))
                .tint(.signBlue)
                .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        } actions: {
            Button("Enregistrer la date") {
                model.moveExam(to: Day(date, calendar: model.clock.calendar))
                dismiss()
            }
            .buttonStyle(ActionButton())
            .accessibilityIdentifier("save-date")
        } secondary: {
            Button("Annuler") { dismiss() }.buttonStyle(BareButton())
        }
        .onAppear { date = (model.today + 30).date(calendar: model.clock.calendar) }
    }
}
