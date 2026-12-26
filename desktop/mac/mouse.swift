// 自动检查用：mouse x y 动作…（move、click、right、drag:dx,dy、esc）
import CoreGraphics
import Foundation
let a = CommandLine.arguments; var p = CGPoint(x: Double(a[1])!, y: Double(a[2])!)
func send(_ t: CGEventType, _ b: CGMouseButton = .left) { CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: b)!.post(tap: .cghidEventTap); usleep(60000) }
for s in a.dropFirst(3) {
  switch s.split(separator: ":")[0] {
  case "move": send(.mouseMoved); p.x += 2; send(.mouseMoved); usleep(600000)
  case "click": send(.leftMouseDown); send(.leftMouseUp)
  case "right": send(.rightMouseDown, .right); send(.rightMouseUp, .right)
  case "drag": let d = s.split(separator: ":")[1].split(separator: ",").map { Double($0)! }; send(.leftMouseDown); for _ in 0..<10 { p.x += d[0] / 10; p.y += d[1] / 10; send(.leftMouseDragged) }; usleep(300000); send(.leftMouseUp)
  case "esc": for d in [true, false] { CGEvent(keyboardEventSource: nil, virtualKey: 53, keyDown: d)!.post(tap: .cghidEventTap); usleep(60000) }
  default: break
  }
}
