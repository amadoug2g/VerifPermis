import SwiftUI
import TroisPointsCore

enum Panel: String, Identifiable {
    case hundred, settings
    var id: String { rawValue }
}

struct RootView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Namespace private var number
    @State private var panel: Panel?

    var body: some View {
        ZStack {
            if !model.progress.onboarded {
                OnboardingView().transition(.opacity)
            } else if model.inSession, model.session != nil {
                SessionView(number: number).transition(.opacity)
            } else {
                HomeView(number: number, panel: $panel).transition(.opacity)
            }
        }
        .nightBackground()
        .animation(model.still ? nil : reduceMotion ? .easeInOut(duration: 0.2) : .spring(duration: 0.55, bounce: 0.12), value: model.inSession)
        .animation(model.still ? nil : .easeInOut(duration: 0.3), value: model.progress.onboarded)
        .fullScreenCover(item: $panel) { panel in
            switch panel {
            case .hundred: HundredView()
            case .settings: SettingsView()
            }
        }
        .onAppear {
            guard let screen = model.debugScreen else { return }
            if screen.hasPrefix("hundred") || screen.hasPrefix("reader") { panel = .hundred }
            if screen.hasPrefix("settings") || screen == "sources" { panel = .settings }
        }
    }
}
