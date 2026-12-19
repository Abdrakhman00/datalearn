// Shared types for step-based widgets ("trace + player" architecture):
// pure logic produces a Trace (a list of frames); the UI renders one frame
// at a time and StepPlayer moves between them.

export interface Trace<TFrame> {
  frames: TFrame[];
}
