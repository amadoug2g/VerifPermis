import SwiftUI
import TroisPointsCore

/// All the scenarios as lamps, from off to lit.
struct HundredView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var type
    @AppStorage("rangeFrom") private var from = 0
    @AppStorage("rangeTo") private var to = 99
    @State private var path: [Reading] = []

    struct Reading: Hashable {
        var numbers: [String]
    }

    private var range: ClosedRange<Int> { min(from, to)...max(from, to) }
    private var inRange: [Scenario] { model.library.scenarios.filter { range.contains($0.value) } }

    var body: some View {
        NavigationStack(path: $path) {
            Page { size in
                Text("Plus tes réponses sont solides, plus la lampe brille. Touche un numéro pour lire ses questions.")
                    .font(.subheadline)
                    .foregroundStyle(Color.softText)
                grid(width: size.width - 40)
                Hairline()
                rangePicker
            } actions: {
                Button("Lancer dans cette plage") {
                    if model.session == nil, model.prepareExam(in: range) {
                        model.inSession = true
                        dismiss()
                    }
                }
                .buttonStyle(ActionButton())
                .disabled(inRange.isEmpty || model.session != nil)
                .accessibilityIdentifier("launch-range")
            } secondary: {
                Button("Lire cette plage") { path = [Reading(numbers: inRange.map(\.number))] }
                    .buttonStyle(BareButton())
                    .disabled(inRange.isEmpty)
                    .accessibilityIdentifier("read-range")
            }
            .foregroundStyle(Color.panelText)
            .nightBackground()
            .navigationTitle("Les scénarios")
            .navigationBarTitleDisplayMode(.inline)
            .solidBar()
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Fermer") { dismiss() }.accessibilityIdentifier("close")
                }
            }
            .navigationDestination(for: Reading.self) { ReaderView(numbers: $0.numbers) }
        }
        .onAppear {
            guard let screen = model.debugScreen, screen.hasPrefix("reader"), path.isEmpty else { return }
            let tap = model.library.scenarios.first { model.library.questions[$0.questions[0]]?.kind == .tap }
            if let tap { path = [Reading(numbers: [tap.number])] }
        }
    }

    private func grid(width: CGFloat) -> some View {
        // Ten by ten, as on the counter. With very large text the lamps need more room.
        let count = type.isAccessibilitySize ? 5 : 10
        let columns = Array(repeating: GridItem(.flexible(), spacing: 2), count: count)
        let lamp = min(22, width / CGFloat(count) - 12)
        return LazyVGrid(columns: columns, spacing: 6) {
            ForEach(model.library.scenarios) { scenario in
                let share = model.share(scenario)
                let chosen = range.contains(scenario.value)
                Button { path = [Reading(numbers: [scenario.number])] } label: {
                    VStack(spacing: 3) {
                        Lamp(color: .lampGreen, level: share == 0 ? 0 : 0.2 + 0.8 * share, size: lamp)
                        Text(scenario.number)
                            .font(.caption2.weight(.medium).monospacedDigit())
                            .foregroundStyle(share >= 1 ? Color.panelText : .softText)
                            .fixedSize()
                    }
                    .frame(maxWidth: .infinity, minHeight: 40)
                    .opacity(chosen ? 1 : 0.3)
                    .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Scénario \(scenario.number)")
                .accessibilityValue("\(Int(share * 100)) pour cent solide")
                .accessibilityIdentifier("cell-\(scenario.number)")
            }
        }
    }

    private var rangePicker: some View {
        ViewThatFits {
            HStack(spacing: 12) {
                Text("Ma plage").font(.headline).fixedSize()
                Spacer(minLength: 0)
                pickers
            }
            VStack(alignment: .leading, spacing: 10) {
                Text("Ma plage").font(.headline)
                HStack(spacing: 16) { pickers }
            }
        }
    }

    @ViewBuilder private var pickers: some View {
        picker("de", $from, id: "from")
        picker("à", $to, id: "to")
    }

    private func picker(_ word: String, _ value: Binding<Int>, id: String) -> some View {
        HStack(spacing: 6) {
            Text(word).foregroundStyle(Color.softText).fixedSize()
            Menu {
                Picker(word, selection: value) {
                    ForEach(0..<100, id: \.self) { Text(String(format: "%02d", $0)).tag($0) }
                }
            } label: {
                // Two digits, always on one line.
                Text(String(format: "%02d", value.wrappedValue))
                    .font(.title3.weight(.semibold).monospacedDigit())
                    .lineLimit(1)
                    .fixedSize()
                    .padding(.horizontal, 14)
                    .frame(minWidth: 56, minHeight: 44)
                    .background(Color.surface, in: .rect(cornerRadius: 10, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous).strokeBorder(Color.hairline))
            }
            .accessibilityLabel(word == "de" ? "Début de la plage" : "Fin de la plage")
            .accessibilityValue(String(format: "%02d", value.wrappedValue))
            .accessibilityIdentifier("range-\(id)")
        }
    }
}

/// Reading without scoring: the question, then the answer when asked for.
struct ReaderView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    let numbers: [String]
    @State private var at = 0
    @State private var position = 0
    @State private var shown = false

    private var scenario: Scenario? { numbers.indices.contains(at) ? model.library.scenario(numbers[at]) : nil }
    private var question: Question? { scenario.flatMap { model.library.questions[$0.questions[position]] } }
    private var last: Bool { at == numbers.count - 1 && position == 2 }

    var body: some View {
        Page(top: at * 3 + position) { size in
            if let question {
                Text("Question \(position + 1) sur 3, \(question.theme.title.lowercased())")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(Color.softText)
                Text(question.ask)
                    .font(.title3.weight(.semibold))
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityIdentifier("ask")
                if shown {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(question.answer).font(.body.weight(.semibold))
                        if let note = question.note { Text(note).font(.footnote).foregroundStyle(Color.softText) }
                        Text(question.why).foregroundStyle(Color.softText)
                    }
                    .accessibilityElement(children: .combine)
                    .accessibilityIdentifier("answer")
                    ReportLink(question: question, scenario: scenario?.number)
                        .id(question.id)
                }
                if question.kind == .tap, let scene = question.scene {
                    SceneView(parts: model.library.parts(in: scene), scene: scene,
                              lit: shown ? (question.targets ?? []).compactMap { model.library.parts[$0] } : [], still: model.still)
                        .frame(maxWidth: .infinity, maxHeight: max(280, size.height * 0.68))
                        .padding(.horizontal, -20)
                        .id(question.id)
                }
            }
        } actions: {
            if !shown {
                Button("Voir la réponse") { shown = true }
                    .buttonStyle(ActionButton())
                    .accessibilityIdentifier("reveal")
            } else {
                Button(last ? "Terminer" : "Suivante") { forward() }
                    .buttonStyle(ActionButton())
                    .accessibilityIdentifier("reader-next")
            }
        }
        .foregroundStyle(Color.panelText)
        .nightBackground()
        .navigationTitle("Scénario \(scenario?.number ?? "")")
        .navigationBarTitleDisplayMode(.inline)
        .solidBar()
        .onAppear { if model.debugScreen == "reader-answer" { shown = true } }
    }

    private func forward() {
        if last { dismiss(); return }
        shown = false
        if position < 2 { position += 1 } else { position = 0; at += 1 }
    }
}
