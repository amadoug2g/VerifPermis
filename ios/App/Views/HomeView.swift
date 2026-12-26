import SwiftUI
import TroisPointsCore

/// The instrument cluster: how ready you are, the counter, and the key.
struct HomeView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dynamicTypeSize) private var type
    let number: Namespace.ID
    @Binding var panel: Panel?

    @State private var needle = 0.0
    @State private var reels = Reels(0)
    @State private var rolling = false
    @State private var launching = false
    @State private var explaining = false
    @State private var sheet: ExamSheet?

    var body: some View {
        GeometryReader { geo in
            let compact = geo.size.height < 640
            ScrollView {
                VStack(spacing: 0) {
                    header
                    if model.asksResult {
                        ResultCard(sheet: $sheet).padding(.top, 12)
                    }
                    Spacer(minLength: compact ? 4 : 16)
                    cluster(width: geo.size.width, height: geo.size.height)
                    Spacer(minLength: compact ? 12 : 24)
                    actions
                }
                .padding(.horizontal, 24)
                .padding(.bottom, 8)
                .frame(minHeight: geo.size.height)
            }
            .scrollBounceBehavior(.basedOnSize)
        }
        .foregroundStyle(Color.panelText)
        .sheet(isPresented: $explaining) { ReadinessSheet() }
        .sheet(item: $sheet) { ExamSheetView(sheet: $0) }
        .onAppear(perform: appear)
        .onChange(of: model.readiness) { _, new in move(to: Double(new) / 100) }
    }

    private var header: some View {
        HStack(alignment: .center) {
            VStack(alignment: .leading, spacing: 2) {
                Text("100\u{00A0}Vérifs").font(.headline)
                if let days = model.daysToExam {
                    Text(days == 0 ? "Examen aujourd’hui" : days == 1 ? "Examen demain" : "Examen dans \(days) jours")
                        .font(.subheadline)
                        .foregroundStyle(Color.softText)
                }
            }
            Spacer()
            RoundButton(symbol: "gearshape", label: "Réglages") { panel = .settings }
                .accessibilityIdentifier("settings")
        }
        .padding(.top, 8)
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
    }

    private func cluster(width: CGFloat, height: CGFloat) -> some View {
        // With very large text the dial gives its room to the words and the button.
        // The question about the exam takes some of the dial's room too.
        let side = type.isAccessibilitySize ? min(width - 48, max(140, height * 0.24))
            : model.asksResult ? min(width - 48, 300, max(150, height * 0.27))
            : min(width - 48, 340, max(200, height * 0.42))
        let drum = min(72, (width - 48 - 40) / 4.2)
        return VStack(spacing: 14) {
            ReadinessGauge(value: needle)
                .frame(width: side, height: side * 0.79)
            Button { explaining = true } label: {
                HStack(spacing: 8) {
                    Text("Prêt à \(model.readiness)\u{00A0}%")
                        .font(.title2.weight(.semibold).monospacedDigit())
                    Image(systemName: "info.circle").font(.footnote).foregroundStyle(Color.softText)
                }
                .foregroundStyle(Color.panelText)
            }
            .buttonStyle(BareButton())
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            .accessibilityHint("Ce que veut dire ce pourcentage")
            .accessibilityIdentifier("readiness")
            Odometer(reels: reels, rolling: rolling, height: drum, number: number)
                .padding(.top, type.isAccessibilitySize ? 0 : 6)
        }
    }

    private var actions: some View {
        VStack(spacing: 10) {
            if let session = model.session, !launching {
                Button(session.scenarioNumber.map { "Reprendre le scénario \($0)" } ?? "Reprendre la révision") { model.resume() }
                    .buttonStyle(ActionButton())
                    .accessibilityIdentifier("resume")
                Button("Abandonner") { model.abandon() }
                    .buttonStyle(BareButton())
                    .accessibilityIdentifier("abandon")
            } else {
                Button("Lancer le compteur") { launch() }
                    .buttonStyle(ActionButton())
                    .disabled(launching || model.library.scenarios.isEmpty)
                    .accessibilityIdentifier("launch")
                let due = model.due.count
                Button { model.startReview() } label: {
                    Text(due == 0 ? "Rien à réviser" : due == 1 ? "Réviser 1 question" : "Réviser \(due) questions")
                }
                .buttonStyle(QuietButton())
                .disabled(due == 0 || launching)
                .accessibilityIdentifier("review")
            }
            Button { panel = .hundred } label: {
                Label("Les \(model.library.scenarios.count) scénarios", systemImage: "square.grid.3x3.fill")
                    .font(.body.weight(.medium))
                    .foregroundStyle(Color.panelText)
            }
            .buttonStyle(BareButton())
            .disabled(launching)
            .accessibilityIdentifier("hundred")
        }
    }

    // MARK: motion

    private var calm: Bool { reduceMotion || model.still }

    private func appear() {
        launching = false
        rolling = false
        reels = Reels(model.progress.odometer)
        let target = Double(model.readiness) / 100
        // Like turning the key: once a day, under a second.
        if !calm, model.progress.lastSweep != model.today {
            model.edit { $0.lastSweep = model.today }
            needle = 0
            withAnimation(.easeInOut(duration: 0.42).delay(0.15)) { needle = 1 }
            withAnimation(.spring(duration: 0.45, bounce: 0.2).delay(0.57)) { needle = target }
        } else {
            needle = target
        }
        if model.launchAgain {
            model.launchAgain = false
            Task {
                try? await Task.sleep(for: .milliseconds(450))
                launch()
            }
        }
        if model.debugScreen == "home-explain" { explaining = true }
        if let screen = model.debugScreen, screen.hasPrefix("score-"), let score = Int(screen.split(separator: "-")[1]) {
            model.answerExam(score)
            sheet = .result
        }
        if model.debugScreen == "postpone" { sheet = .newDate }
    }

    private func move(to target: Double) {
        withAnimation(calm ? nil : .spring(duration: 0.6, bounce: 0.2)) { needle = target }
    }

    private func launch() {
        guard !launching, model.session == nil, model.prepareExam() else { return }
        launching = true
        if calm {
            reels = Reels(model.progress.odometer)
            model.inSession = true
            return
        }
        rolling = true
        reels.roll(to: model.progress.odometer)
        Task {
            var elapsed = 0.0
            for i in 0..<6 {
                let settle = Reels.duration(i) * 0.9
                try? await Task.sleep(for: .seconds(settle - elapsed))
                elapsed = settle
                Haptics.tick()
            }
            try? await Task.sleep(for: .milliseconds(450))
            model.inSession = true
        }
    }
}

/// What the percentage means, in plain words.
struct ReadinessSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Text("Prêt à \(model.readiness)\u{00A0}%")
                    .font(.title.weight(.bold).monospacedDigit())
                    .accessibilityAddTraits(.isHeader)
                Text("Une question réussie deux jours différents est solide. Réussie un seul jour, elle compte à moitié.")
                Text("Le pourcentage, c’est la part solide de chaque scénario, en moyenne sur les \(model.library.scenarios.count).")
                Text("Une question ratée repart de zéro. Elle revient à la fin, posée autrement.")
                    .foregroundStyle(Color.softText)
                Hairline()
                Text("\(model.solidCount) questions solides sur \(model.library.questions.count)")
                    .font(.headline.monospacedDigit())
                Button("Compris") { dismiss() }
                    .buttonStyle(QuietButton())
                    .padding(.top, 8)
            }
            .font(.body)
            .foregroundStyle(Color.panelText)
            .padding(24)
        }
        .presentationDetents([.medium, .large])
        .presentationBackground(Color.surface)
    }
}
