import SwiftUI
import TroisPointsCore

/// One screen: what it is, the exam date if there is one, start.
struct OnboardingView: View {
    @Environment(AppModel.self) private var model
    @State private var hasDate = false
    @State private var date = Date()

    var body: some View {
        ScrollView {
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

                Text("Trois points")
                    .font(.largeTitle.weight(.bold))
                    .accessibilityAddTraits(.isHeader)
                Text("À l’examen, l’inspecteur lit les deux derniers chiffres du compteur. Ils désignent trois questions, un point chacune.")
                    .font(.title3)
                Text("Ici, tu touches les vraies pièces de la voiture, tu réponds de mémoire, et ce que tu rates revient au bon moment.")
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
            .padding(.horizontal, 24)
            .padding(.bottom, 24)
        }
        .scrollBounceBehavior(.basedOnSize)
        .safeAreaInset(edge: .bottom) {
            Button("Commencer") {
                model.edit {
                    $0.onboarded = true
                    if hasDate { $0.preferences.exam = Day(date, calendar: model.clock.calendar) }
                }
            }
            .buttonStyle(ActionButton())
            .accessibilityIdentifier("start")
            .padding(.horizontal, 24)
            .padding(.vertical, 12)
        }
        .onAppear { date = (model.today + 30).date(calendar: model.clock.calendar) }
    }
}
