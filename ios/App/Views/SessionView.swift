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

/// A scrolling page with its actions held at the bottom, on an opaque ground.
/// At accessibility sizes the secondary actions scroll with the page instead.
struct Page<Content: View, Actions: View, Secondary: View>: View {
    @Environment(\.dynamicTypeSize) private var type
    /// The page scrolls again each time this changes.
    var top: AnyHashable = 0
    /// Where it scrolls to: "top", or the id of something in the content.
    var focus = "top"
    var bar = true
    @ViewBuilder var content: (CGSize) -> Content
    @ViewBuilder var actions: Actions
    @ViewBuilder var secondary: Secondary

    var body: some View {
        GeometryReader { geo in
            ScrollViewReader { scroll in
                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        Color.clear.frame(height: 0).id("top")
                        content(geo.size)
                        if type.isAccessibilitySize {
                            VStack(spacing: 8) { secondary }.frame(maxWidth: .infinity)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 20)
                    .padding(.bottom, bar ? 24 : 8)
                }
                .scrollBounceBehavior(.basedOnSize)
                .scrollDismissesKeyboard(.interactively)
                .onChange(of: top) { scroll.scrollTo(focus, anchor: .top) }
                .task {
                    guard focus != "top" else { return }
                    try? await Task.sleep(for: .milliseconds(350))
                    scroll.scrollTo(focus, anchor: .top)
                }
            }
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            if bar {
                VStack(spacing: 8) {
                    actions
                    if !type.isAccessibilitySize { secondary }
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 10)
                .frame(maxWidth: .infinity)
                .background(Color.asphalt.ignoresSafeArea(edges: .bottom))
                // The text fades out before it reaches the bar.
                .overlay(alignment: .top) {
                    LinearGradient(colors: [Color.asphalt.opacity(0), Color.asphalt], startPoint: .top, endPoint: .bottom)
                        .frame(height: 24)
                        .offset(y: -24)
                        .allowsHitTesting(false)
                }
                .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            }
        }
    }
}

extension Page where Secondary == EmptyView {
    init(top: AnyHashable = 0, focus: String = "top", bar: Bool = true,
         @ViewBuilder content: @escaping (CGSize) -> Content, @ViewBuilder actions: () -> Actions) {
        self.init(top: top, focus: focus, bar: bar, content: content, actions: actions, secondary: { EmptyView() })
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
