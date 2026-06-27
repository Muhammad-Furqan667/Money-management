import './Spinner.css'

export default function Spinner({ size = 28, fullPage = false }) {
  const spinner = (
    <span
      className="spinner"
      style={{ width: size, height: size, borderWidth: Math.max(2, size / 10) }}
    />
  )
  if (fullPage) {
    return <div className="spinner-fullpage">{spinner}</div>
  }
  return spinner
}
