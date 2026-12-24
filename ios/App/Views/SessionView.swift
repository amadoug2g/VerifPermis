import SwiftUI
import TroisPointsCore

/// An exam or a review, one question at a time.
struct SessionView: View {
    @Environment(AppModel.self) private var model
    let number: Namespace.ID

    var body: some View {
        if let session = model.session {
            VStack(spacing: 0) {
                header(session)
                if session.phase == .finished {
                    ResultView(session: session)
                } else if let question = model.question, let item = session.item {
                    QuestionView(session: session, item: item, question: question)
                        .id(session.index)
                        .transition(.opacity)
                }
            }
            .foregroundStyle(Color.panelText)
            .animation(model.still ? nil : .easeInOut(duration: 0.25), value: session.index)
        }
    }

    private func header(_ session: ExamSession) -> some View {
        ZStack {
            HStack {
                RoundButton(symbol: "xmark", label: "Arrêter") { model.leave() }
                    .accessibilityIdentifier("stop")
                Spacer()
                if let _ = session.scenarioNumber {
                    PointLamps(won: session.won, current: session.phase == .finished ? -1 : session.index)
                        .padding(.trailing, 4)
                } else if session.phase != .finished {
                    Text("\(session.index + 1) sur \(session.items.count)")
                        .font(.subheadline.monospacedDigit())
                        .foregroundStyle(Color.softText)
                        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
                }
            }
            if let scenario = session.scenarioNumber {
                DrumWindow(padding: 4) {
                    NumberPlate(values: scenario.compactMap { $0.wholeNumberValue.map(Double.init) }, height: 36)
                        .matchedGeometryEffect(id: "number", in: number)
                }
                .accessibilityElement()
                .accessibilityLabel("Scénario \(scenario)")
                .accessibilityIdentifier("scenario-number")
            } else {
                Text("Révision").font(.headline).dynamicTypeSize(...DynamicTypeSize.accessibility1)
            }
        }
        .padding(.horizontal, 20)
        .padding(.top, 6)
        .padding(.bottom, 8)
    }
}

extension Theme {
    var title: String {
        switch self {
        case .interieur, .exterieur: "Le geste"
        case .securite: "Sécurité routière"
        case .secours: "Premiers secours"
        }
    }
}

/// A scrolling page with its actions held at the bottom.
struct Page<Content: View, Actions: View>: View {
    /// Changes when the page should return to its top.
    var top: AnyHashable = 0
    @ViewBuilder var content: (CGSize) -> Content
    @ViewBuilder var actions: Actions

    var body: some View {
        GeometryReader { geo in
            ScrollViewReader { scroll in
                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        Color.clear.frame(height: 0).id("top")
                        content(geo.size)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 20)
                    .padding(.bottom, 16)
                }
                .scrollBounceBehavior(.basedOnSize)
                .scrollDismissesKeyboard(.interactively)
                .onChange(of: top) { scroll.scrollTo("top", anchor: .top) }
            }
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(spacing: 8) { actions }
                .padding(.horizontal, 20)
                .padding(.vertical, 10)
                .frame(maxWidth: .infinity)
                .background(Color.asphalt.opacity(0.94).ignoresSafeArea())
        }
    }
}

struct Caption: View {
    let theme: Theme
    var retry = false
    var body: some View {
        Text(retry ? "\(theme.title), posée autrement" : theme.title)
            .font(.subheadline.weight(.semibold))
            .foregroundStyle(retry ? Color.lampAmber : Color.softText)
    }
}
