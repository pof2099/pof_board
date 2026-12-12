import ActivityKit
import SwiftUI
import WidgetKit

@main
struct PofLiveBundle: WidgetBundle {
    var body: some Widget { PofLiveActivity() }
}

struct PofLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PofAttributes.self) { ctx in
            // Sperrbildschirm
            HStack(spacing: 12) {
                Circle().fill(ctx.state.active ? Color.green : Color.gray).frame(width: 12, height: 12)
                VStack(alignment: .leading, spacing: 2) {
                    Text(ctx.state.active ? "Claude arbeitet" : "Claude pausiert")
                        .font(.system(size: 13, weight: .medium)).foregroundStyle(.secondary)
                    Text(ctx.state.text).font(.system(size: 16, weight: .semibold)).lineLimit(2)
                }
                Spacer(minLength: 0)
                Text(ctx.state.since, style: .timer).font(.system(size: 13).monospacedDigit())
                    .foregroundStyle(.secondary).frame(width: 52, alignment: .trailing)
            }
            .padding(16)
            .activityBackgroundTint(.black)
            .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Circle().fill(ctx.state.active ? Color.green : Color.gray).frame(width: 12, height: 12).padding(.top, 6)
                }
                DynamicIslandExpandedRegion(.center) { Text(ctx.state.text).lineLimit(2).font(.system(size: 15, weight: .semibold)) }
                DynamicIslandExpandedRegion(.trailing) { Text(ctx.state.since, style: .timer).monospacedDigit().frame(width: 52) }
            } compactLeading: {
                Circle().fill(ctx.state.active ? Color.green : Color.gray).frame(width: 10, height: 10)
            } compactTrailing: {
                Text("pof").font(.system(size: 12, weight: .semibold))
            } minimal: {
                Circle().fill(ctx.state.active ? Color.green : Color.gray).frame(width: 10, height: 10)
            }
        }
    }
}
