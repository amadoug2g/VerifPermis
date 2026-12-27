import SwiftUI
import TroisPointsCore

struct QuestionView: View {
    let session: ExamSession
    let item: ExamSession.Item
    let question: Question

    var body: some View {
        switch question.kind {
        case .tap: TapView(session: session, item: item, question: question)
        case .choice: ChoiceView(session: session, item: item, question: question)
        case .recall: RecallView(session: session, item: item, question: question)
        }
    }
}

private extension ExamSession.Item {
    func text(_ q: Question) -> String { usesReask ? q.reask : q.ask }
}

private struct Ask: View {
    let text: String
    var large = false
    var body: some View {
        Text(text)
            .font(large ? .title.weight(.semibold) : .title3.weight(.semibold))
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityAddTraits(.isHeader)
            .accessibilityIdentifier("ask")
    }
}

private struct Verdict: View {
    let title: String
    let point: Bool
    var body: some View {
        HStack(spacing: 10) {
            Lamp(color: point ? .lampGreen : .lampAmber, level: 1, size: 12)
            Text(title).font(.title2.weight(.bold))
        }
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("verdict")
    }
}

private struct NextButton: View {
    @Environment(AppModel.self) private var model
    let session: ExamSession
    var body: some View {
        Button(session.index + 1 < session.items.count ? "Continuer" : "Voir le résultat") {
            model.act { s, _ in s.next(); return nil }
        }
        .buttonStyle(ActionButton())
        .accessibilityIdentifier("next")
    }
}

// MARK: the gesture

struct TapView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dynamicTypeSize) private var type
    let session: ExamSession
    let item: ExamSession.Item
    let question: Question
    @State private var textHeight: CGFloat = 0
    @State private var picture = CGRect.zero
    @State private var panelHeight: CGFloat = 0
    @State private var pageHeight: CGFloat = 0

    private var parts: [ScenePart] { model.library.parts(in: question.scene ?? "") }
    private var targets: [ScenePart] { (question.targets ?? []).compactMap { model.library.parts[$0] } }

    var body: some View {
        GeometryReader { outer in
            let roomy = outer.size.height >= 640 && !type.isAccessibilitySize
            // On a large screen the drawing does not move once answered: the answer comes in a panel,
            // wherever it leaves the lit parts in view.
            let edge = roomy && revealed ? panelEdge : nil
            page(roomy: roomy, floating: roomy && revealed && edge != .nowhere)
                .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { pageHeight = $0 }
                .overlay(alignment: edge == .top ? .top : .bottom) {
                    if roomy && revealed && edge != .nowhere { panel }
                }
                .coordinateSpace(.named("tap"))
        }
    }

    private enum PanelEdge { case top, bottom, nowhere }

    private var panelEdge: PanelEdge {
        guard panelHeight > 0, picture.height > 0 else { return .bottom }
        let zones = targets.flatMap(\.zones)
        let highest = picture.minY + (zones.map(\.y).min() ?? 0) * picture.height
        let lowest = picture.minY + (zones.map { $0.y + $0.height }.max() ?? 1) * picture.height
        if pageHeight - panelHeight >= lowest + 8 { return .bottom }
        if panelHeight <= highest - 8 { return .top }
        return .nowhere
    }

    private func page(roomy: Bool, floating: Bool) -> some View {
        Page(top: session.phase, focus: type.isAccessibilitySize && session.phase != .asking ? "feedback" : "top", bar: revealed && !floating) { size in
            // On a short screen the answered question makes room for the answer and the drawing.
            let short = revealed && !roomy && size.height < 600 && !type.isAccessibilitySize
            VStack(alignment: .leading, spacing: short ? 8 : 12) {
                if !short {
                    Caption(theme: question.theme, retry: item.isRetry)
                    Ask(text: item.text(question))
                }
                if floating {
                    // Holds the place of the hint, so that nothing moves.
                    hint.hidden()
                } else {
                    feedback.id("feedback")
                    if revealed {
                        variation
                        report
                    }
                }
            }
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { textHeight = $0 }
            // As large as the screen allows with everything in view. With very large text, full width.
            SceneView(parts: parts, scene: question.scene ?? "", lit: revealed ? targets : [], wrong: wrong, still: model.still, touch: revealed ? nil : { touch($0) })
                .frame(height: type.isAccessibilitySize ? size.width * 1.25
                       : min(size.width * 1.25, max(220, size.height - textHeight - (revealed && !floating ? 40 : 44))))
                .frame(maxWidth: .infinity)
                .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("tap")) } action: { picture = $0 }
                .padding(.horizontal, -20)
        } actions: {
            if revealed && !floating { NextButton(session: session) }
        }
    }

    private var panel: some View {
        VStack(alignment: .leading, spacing: 12) {
            feedback
            variation
            report
            NextButton(session: session)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.surface, in: .rect(cornerRadius: 20, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 20, style: .continuous).strokeBorder(Color.hairline))
        .shadow(color: .black.opacity(0.5), radius: 16, y: 6)
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { panelHeight = $0 }
    }

    private var variation: some View {
        Text("Dans ta voiture, ça peut être ailleurs.")
            .font(.footnote)
            .foregroundStyle(Color.softText)
    }

    private var report: some View {
        ReportLink(question: question, scenario: session.scenarioNumber)
    }

    private var hint: some View {
        Text(item.isRetry ? "Touche la pièce. C’est pour t’entraîner." : "Touche la pièce. Le premier essai compte.")
            .font(.subheadline)
            .foregroundStyle(Color.softText)
    }

    /// Several different parts can be right: the official answer says it better than a list of names.
    private var naming: String {
        targets.count > 1 ? "C’est là. \(question.answer)" : Wording.this(targets.first?.name ?? "")
    }

    private var revealed: Bool { if case .revealed = session.phase { true } else { false } }

    private var wrong: ScenePart? {
        switch session.phase {
        case .secondTry(let id): model.library.parts[id]
        case .revealed(let o): o.found ? nil : o.touched.flatMap { model.library.parts[$0] }
        default: nil
        }
    }

    @ViewBuilder private var feedback: some View {
        switch session.phase {
        case .secondTry(let id):
            if let part = model.library.parts[id] {
                VStack(alignment: .leading, spacing: 4) {
                    Text(Wording.this(part.name, lead: "Ça")).font(.headline)
                    Text("\(Wording.tidy(part.role)) Essaie encore.").foregroundStyle(Color.softText)
                }
                .accessibilityElement(children: .combine)
                .accessibilityIdentifier("wrong")
            }
        case .revealed(let outcome):
            VStack(alignment: .leading, spacing: 6) {
                Verdict(title: outcome.point ? "Oui, un point" : outcome.found ? "Trouvé, mais pas de point" : "C’était là", point: outcome.point)
                Text(naming).font(.headline)
                Text(question.why).foregroundStyle(Color.softText)
                if let note = question.note { Text(note).font(.footnote).foregroundStyle(Color.softText) }
            }
        default:
            hint
        }
    }

    private func touch(_ id: String) {
        let phase = model.act { s, q in s.tap(id, on: q) }
        if case .revealed(let outcome) = phase, outcome.found { Haptics.hit() } else { Haptics.miss() }
        if let phase, let part = model.library.parts[id] {
            let spoken: String = if case .secondTry = phase { "\(Wording.this(part.name, lead: "Ça")) Essaie encore." }
                else { naming }
            AccessibilityNotification.Announcement(spoken).post()
        }
    }
}

// MARK: a colour or another choice

struct ChoiceView: View {
    @Environment(AppModel.self) private var model
    let session: ExamSession
    let item: ExamSession.Item
    let question: Question

    var body: some View {
        Page(top: session.phase) { size in
            Caption(theme: question.theme, retry: item.isRetry)
            Ask(text: item.text(question), large: true)
                .padding(.bottom, size.height > 600 ? 24 : 4)
            ForEach(Array((question.choices ?? []).enumerated()), id: \.offset) { i, choice in
                row(i, choice)
            }
            if let outcome {
                Verdict(title: outcome.point ? "Oui, un point" : "Pas cette fois", point: outcome.point)
                    .padding(.top, 8)
                Text(question.answer).font(.headline)
                if let note = question.note { Text(note).font(.footnote).foregroundStyle(Color.softText) }
                Text(question.why).foregroundStyle(Color.softText)
                ReportLink(question: question, scenario: session.scenarioNumber)
            }
        } actions: {
            if outcome != nil { NextButton(session: session) }
        }
    }

    private var outcome: ExamSession.Outcome? { if case .revealed(let o) = session.phase { o } else { nil } }

    private func row(_ i: Int, _ choice: String) -> some View {
        let right = outcome != nil && i == question.correct
        let mistaken = outcome?.choice == i && i != question.correct
        return Button {
            let phase = model.act { s, q in s.choose(i, on: q) }
            if case .revealed(let o) = phase, o.point { Haptics.hit() } else { Haptics.miss() }
        } label: {
            HStack(spacing: 14) {
                if let lamp = Self.colour(choice) { Lamp(color: lamp, level: 1, size: 18) }
                Text(choice).font(.title3.weight(.semibold))
                Spacer()
                if right { Image(systemName: "checkmark").foregroundStyle(Color.lampGreen) }
                if mistaken { Image(systemName: "xmark").foregroundStyle(Color.lampRed) }
            }
            .padding(.horizontal, 18)
            .frame(maxWidth: .infinity, minHeight: 64)
            .background(Color.surface, in: .rect(cornerRadius: 14, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous)
                .strokeBorder(right ? Color.lampGreen : mistaken ? Color.lampRed : Color.hairline, lineWidth: right || mistaken ? 2 : 1))
        }
        .buttonStyle(.plain)
        .disabled(outcome != nil)
        .accessibilityValue(right ? "bonne réponse" : mistaken ? "ta réponse" : "")
        .accessibilityIdentifier("choice-\(i)")
    }

    static func colour(_ word: String) -> Color? {
        let w = word.lowercased()
        if w.hasPrefix("rouge") { return .lampRed }
        if w.hasPrefix("orange") { return .lampAmber }
        if w.hasPrefix("vert") { return .lampGreen }
        if w.hasPrefix("bleu") { return .lampBlue }
        return nil
    }
}

// MARK: from memory

struct RecallView: View {
    @Environment(AppModel.self) private var model
    let session: ExamSession
    let item: ExamSession.Item
    let question: Question
    @FocusState private var focused: Bool

    var body: some View {
        Page(top: session.phase) { size in
            Caption(theme: question.theme, retry: item.isRetry)
            switch session.phase {
            case .asking:
                Ask(text: item.text(question), large: true)
                    .padding(.top, size.height > 600 ? 24 : 4)
                Text("Réponds à voix haute, comme devant l’inspecteur.")
                    .foregroundStyle(Color.softText)
            case .writing:
                Ask(text: item.text(question))
                editor
            case .comparing:
                comparing
            default:
                revealed
            }
        } actions: {
            actions
        } secondary: {
            if session.phase == .asking || session.phase == .writing {
                ViewThatFits {
                    HStack(spacing: 24) { quiet }
                    VStack(spacing: 0) { quiet }
                }
            }
        }
    }

    @ViewBuilder private var actions: some View {
        switch session.phase {
        case .asking, .writing:
            Button("J’ai ma réponse") {
                focused = false
                model.act { s, _ in s.haveAnswer(); return nil }
            }
            .buttonStyle(ActionButton())
            .accessibilityIdentifier("have-answer")
        case .comparing:
            Button("Valider") {
                let phase = model.act { s, q in s.validate(on: q) }
                if case .revealed(let o) = phase, o.point { Haptics.hit() } else { Haptics.miss() }
            }
            .buttonStyle(ActionButton())
            .accessibilityIdentifier("validate")
        default:
            NextButton(session: session)
        }
    }

    @ViewBuilder private var quiet: some View {
        if session.phase == .asking {
            Button("Écrire ma réponse") {
                model.act { s, _ in s.startWriting(); return nil }
                focused = true
            }
            .buttonStyle(BareButton())
            .accessibilityIdentifier("write")
        }
        Button("Je ne sais pas") {
            focused = false
            model.act { s, _ in s.giveUp() }
        }
        .buttonStyle(BareButton())
        .accessibilityIdentifier("give-up")
    }

    private var editor: some View {
        TextEditor(text: Binding(get: { session.written }, set: { text in model.act { s, _ in s.written = text; return nil } }))
            .focused($focused)
            .font(.title3)
            .scrollContentBackground(.hidden)
            .padding(10)
            .frame(minHeight: 150)
            .background(Color.surface, in: .rect(cornerRadius: 14, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(Color.hairline))
            .accessibilityLabel("Ta réponse")
            .accessibilityIdentifier("editor")
    }

    @ViewBuilder private var written: some View {
        if !session.written.isEmpty {
            VStack(alignment: .leading, spacing: 4) {
                Text("Ta réponse").font(.subheadline).foregroundStyle(Color.softText)
                Text(session.written).font(.title3)
            }
            .accessibilityElement(children: .combine)
        }
    }

    @ViewBuilder private var comparing: some View {
        Text(item.text(question)).font(.headline).accessibilityAddTraits(.isHeader)
        written
        VStack(alignment: .leading, spacing: 0) {
            Text(tickInstruction).font(.subheadline).foregroundStyle(Color.softText).padding(.bottom, 6)
            Hairline()
            ForEach(Array((question.points ?? []).enumerated()), id: \.offset) { i, point in
                tick(i, point)
                Hairline()
            }
        }
        official
        Button {
            model.act { s, _ in s.saidFalse.toggle(); return nil }
        } label: {
            HStack(spacing: 14) {
                Image(systemName: session.saidFalse ? "exclamationmark.triangle.fill" : "exclamationmark.triangle")
                    .foregroundStyle(session.saidFalse ? Color.lampRed : .softText)
                    .frame(width: 30)
                Text("J’ai dit quelque chose de faux")
                    .foregroundStyle(session.saidFalse ? Color.panelText : .softText)
                Spacer(minLength: 0)
            }
            .frame(minHeight: 48)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(session.saidFalse ? .isSelected : [])
        .accessibilityIdentifier("said-false")
    }

    private var tickInstruction: String {
        if let need = question.need { return need == 1 ? "Coche les points cités. Un seul suffit." : "Coche les points cités. \(need) suffisent." }
        return "Coche les points cités."
    }

    private func tick(_ i: Int, _ point: Point) -> some View {
        let on = session.ticked.contains(i)
        return Button {
            Haptics.tick()
            model.act { s, _ in s.toggle(i); return nil }
        } label: {
            HStack(spacing: 14) {
                ZStack {
                    Circle().strokeBorder(on ? Color.clear : Color.softText.opacity(0.7), lineWidth: 1.5)
                    if on {
                        Circle().fill(Color.lampGreen)
                        Image(systemName: "checkmark").font(.system(size: 15, weight: .bold)).foregroundStyle(Color.asphalt)
                    }
                }
                .frame(width: 30, height: 30)
                VStack(alignment: .leading, spacing: 2) {
                    Text(point.text).font(.title3.weight(.medium)).multilineTextAlignment(.leading)
                    if !point.required && question.need == nil {
                        Text("Pas obligatoire pour le point").font(.footnote).foregroundStyle(Color.softText)
                    }
                }
                Spacer(minLength: 0)
            }
            .padding(.vertical, 12)
            .frame(minHeight: 56)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
        .accessibilityIdentifier("point-\(i)")
    }

    private var official: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("Réponse officielle").font(.subheadline).foregroundStyle(Color.softText)
            Text(question.answer).font(.body.weight(.medium))
            if let note = question.note {
                Text(note).font(.footnote).foregroundStyle(Color.softText).padding(.top, 4)
            }
        }
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder private var revealed: some View {
        if case .revealed(let outcome) = session.phase {
            Text(item.text(question)).font(.headline).accessibilityAddTraits(.isHeader)
            Verdict(title: outcome.point ? "Un point" : outcome.gaveUp ? "Voilà la réponse" : "Pas de point cette fois", point: outcome.point)
                .padding(.top, 8)
            official
            Text(question.why).foregroundStyle(Color.softText)
            ReportLink(question: question, scenario: session.scenarioNumber)
        }
    }
}
