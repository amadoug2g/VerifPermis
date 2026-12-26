import SwiftUI
import TroisPointsCore

@main
struct TroisPointsApp: App {
    @Environment(\.scenePhase) private var phase
    @State private var model = AppModel.launch()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
                .preferredColorScheme(.dark)
                .tint(.panelText)
                .dynamicTypeSize(...DynamicTypeSize.accessibility3)
                .onChange(of: phase) { _, new in if new == .active { model.wake() } }
        }
    }
}
