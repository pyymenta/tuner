import { render, screen } from '@testing-library/react'
import App from './App'

test('renders without crashing', () => {
  render(<App />)
  // In idle state, shows the start button
  expect(screen.getByRole('button', { name: /start tuner/i })).toBeInTheDocument()
})
