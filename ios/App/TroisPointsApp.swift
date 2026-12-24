import SwiftUI
import TroisPointsCore

@main
struct TroisPointsApp: App {
    @State private var model = AppModel.launch()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
                .preferredColorScheme(.dark)
                .tint(.panelText)
                .dynamicTypeSize(...DynamicTypeSize.accessibility3)
        }
    }
}
