import SwiftUI
import TroisPointsCore

/// One screen: what it is, the exam date if there is one, start.
struct OnboardingView: View {
    @Environment(AppModel.self) private var model
    @State private var hasDate = false
    @State private var date = Date()

    var body: some View {
        Page { _ in
            VStack(alignment: .leading, spacing: 20) {
                HStack {
                    Spacer()
                    DrumWindow(padding: 8) {
                        NumberPlate(values: [4, 2], height: 92)
                    }
                    Spacer()
                }
                .padding(.vertical, 12)
                .accessibilityHidden(true)

                VStack(alignment: .leading, spacing: 8) {
                    Text("100\u{00A0}Vérifs")
                        .font(.largeTitle.weight(.bold))
                        .accessibilityAddTraits(.isHeader)
                        .accessibilityIdentifier("name")
                    Text("Révise les questions de vérification pour assurer le jour\u{00A0}J.")
                        .font(.title3.weight(.semibold))
                }
                Text("À l’examen, l’inspecteur lit les deux derniers chiffres du compteur. Ça donne tes trois questions, un point chacune.")
                    .font(.body)
                Text("Ici, touche les pièces de la voiture et réponds de mémoire. Une question ratée revient.")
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
