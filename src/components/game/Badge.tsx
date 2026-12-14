// Silhuetas em uma grade de 16 × 16.
const shapes: Record<string, string> = {
  'first-run': 'M4 2H6V3H8V4H10V5H12V6H14V10H12V11H10V12H8V13H6V14H4Z',
  'first-win':
    'M7 1H9V4H10V6H15V8H13V10H11V12H12V15H10V14H9V13H7V14H6V15H4V12H5V10H3V8H1V6H6V4H7Z',
  'ten-wins': 'M3 3H13V5H15V8H13V10H11V12H9V14H7V12H5V10H3V8H1V5H3ZM4 5V7H7V5Z',
  quarter: 'M1 3H3V5H5V7H6V5H7V2H9V5H10V7H11V5H13V3H15V11H1ZM2 12H14V14H2Z',
  chapter: 'M2 2H14V14H2ZM4 4V11H7V5H6V4ZM9 5V11H12V4H10V5Z',
  'streak-five':
    'M6 1H8V2H10V4H11V7H12V5H13V7H14V12H13V13H12V14H10V11H9V9H7V11H6V14H4V13H3V12H2V7H3V5H4V8H5V6H6Z',
  mastery:
    'M4 2H12V3H15V8H13V9H11V10H9V12H12V14H4V12H7V10H5V9H3V8H1V3H4ZM3 5V7H5V5ZM11 5V7H13V5Z',
}
export function Badge({ id }: { id: string }) {
  return (
    <svg
      className="badge"
      aria-hidden="true"
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
    >
      <path
        d="M3 0H17V1H19V3H20V17H19V19H17V20H3V19H1V17H0V3H1V1H3Z"
        fill="currentColor"
        opacity=".14"
      />
      <path
        d={shapes[id]}
        transform="translate(2 2)"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  )
}
