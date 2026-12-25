import SwiftUI
import TroisPointsCore

/// One screen: what it is, the exam date if there is one, start.
struct OnboardingView: View {
    @Environment(AppModel.self) private var model
    @State private var hasDate = false
    @State private var date = Date()

    var body: some View {
        Page { _ in
            VStack(alignment: .leading, spacing: 24) {
                HStack {
                    Spacer()
                    DrumWindow(padding: 8) {
                        NumberPlate(values: [4, 2], height: 92)
                    }
                    Spacer()
                }
                .padding(.vertical, 28)
                .accessibilityHidden(true)

                VStack(alignment: .leading, spacing: 8) {
                    Text("100\u{00A0}Vérifs")
                        .font(.largeTitle.weight(.bold))
                        .accessibilityAddTraits(.isHeader)
                        .accessibilityIdentifier("name")
                    Text("Tire un numéro. Tu sais répondre.")
                        .font(.title3.weight(.semibold))
                }
                Text("Le jour J, l’inspecteur lit les deux derniers chiffres du compteur. Ça donne tes trois questions, un point chacune.")
                    .font(.title3)
                Text("Ici, tu touches les pièces de la voiture et tu réponds de mémoire. Ce que tu rates revient.")
                    .font(.body)
                    .foregroundStyle(Color.softText)

                Hairline().padding(.top, 8)
                Toggle("J’ai une date d’examen", isOn: $hasDate)
                    .tint(.signBlue)
                    .frame(minHeight: 44)
                    .accessibilityIdentifier("has-date")
                if hasDate {
                    DatePicker("Date de l’examen", selection: $date, in: model.clock.now()..., displayedComponents: .date)
                        .environment(\.locale, Locale(identifier: "fr_FR"))
                        .frame(minHeight: 44)
                }
                Hairline()
            }
            .foregroundStyle(Color.panelText)
            .padding(.horizontal, 4)
        } actions: {
            Button("Commencer") {
                model.edit {
                    $0.onboarded = true
                    if hasDate { $0.preferences.exam = Day(date, calendar: model.clock.calendar) }
                }
            }
            .buttonStyle(ActionButton())
            .accessibilityIdentifier("start")
        }
        .onAppear { date = (model.today + 30).date(calendar: model.clock.calendar) }
    }
}
