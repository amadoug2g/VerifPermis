import SwiftUI
import TroisPointsCore

struct ResultView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let session: ExamSession
    @State private var turned = 0.0

    private var exam: Bool { session.scenarioNumber != nil }

    var body: some View {
        Page { _ in
            VStack(spacing: 14) {
                if exam { score } else { reviewScore }
                Text(sentence)
                    .font(.title3.weight(.semibold))
                    .multilineTextAlignment(.center)
                Text("Prêt à \(model.readiness)\u{00A0}%")
                    .font(.subheadline.monospacedDigit())
                    .foregroundStyle(Color.softText)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 24)

            if !session.missed.isEmpty {
                Text("À revoir").font(.headline).accessibilityAddTraits(.isHeader)
                Hairline()
                ForEach(session.missed, id: \.self) { id in
                    if let q = model.library.questions[id] {
                        VStack(alignment: .leading, spacing: 6) {
                            Caption(theme: q.theme)
                            Text(q.ask).font(.body.weight(.semibold))
                            Text(q.answer)
                            if let note = q.note { Text(note).font(.footnote).foregroundStyle(Color.softText) }
                            Text(q.why).font(.subheadline).foregroundStyle(Color.softText)
                        }
                        .accessibilityElement(children: .combine)
                        Hairline()
                    }
                }
            }
        } actions: {
            if exam {
                Button("Relancer le compteur") {
                    model.launchAgain = true
                    model.leave()
                }
                .buttonStyle(ActionButton())
                .accessibilityIdentifier("again")
            } else {
                Button("Retour au tableau de bord") { model.leave() }
                    .buttonStyle(ActionButton())
                    .accessibilityIdentifier("home")
            }
        } secondary: {
            if exam {
                Button("Retour au tableau de bord") { model.leave() }
                    .buttonStyle(BareButton())
                    .accessibilityIdentifier("home")
            }
        }
        .onAppear {
            if reduceMotion || model.still { turned = Double(session.score) }
            else {
                withAnimation(.timingCurve(0.3, 0.05, 0.15, 1.02, duration: 1.1).delay(0.35)) { turned = Double(session.score + 10) }
                Haptics.tick()
            }
        }
    }

    private var score: some View {
        HStack(alignment: .center, spacing: 16) {
            DrumWindow(padding: 8) {
                Drum(value: turned, reversed: true).frame(width: 84, height: 124)
            }
            Text("sur 3")
                .font(.title.weight(.semibold))
                .foregroundStyle(Color.softText)
                .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(session.score) points sur 3")
        .accessibilityIdentifier("score")
    }

    private var reviewScore: some View {
        VStack(spacing: 6) {
            Text("\(session.score) sur \(session.firstPassCount)")
                .font(.system(size: 56, weight: .semibold).monospacedDigit())
                .accessibilityIdentifier("score")
            Text("Révision terminée").foregroundStyle(Color.softText)
        }
    }

    private var sentence: String {
        guard exam else { return session.missed.isEmpty ? "Tout est revenu." : "Le reste reviendra bientôt." }
        switch session.score {
        case 3: return "Les trois points. Comme ça le jour venu."
        case 2: return "Deux points. Le troisième est juste là."
        case 1: return "Un point. Il en reste deux à prendre."
        default: return "Pas de point cette fois. Elles reviendront."
        }
    }
}
