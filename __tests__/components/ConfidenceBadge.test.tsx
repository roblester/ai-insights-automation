import { render, screen } from '@testing-library/react'
import { ConfidenceBadge } from '@/components/ConfidenceBadge'

test('renders TRUE_INSIGHT label', () => {
  render(<ConfidenceBadge label="TRUE_INSIGHT" confidence={5} />)
  expect(screen.getByText('TRUE INSIGHT')).toBeInTheDocument()
})

test('renders CANDIDATE_INSIGHT label', () => {
  render(<ConfidenceBadge label="CANDIDATE_INSIGHT" confidence={3} />)
  expect(screen.getByText('CANDIDATE INSIGHT')).toBeInTheDocument()
})

test('renders TREND label', () => {
  render(<ConfidenceBadge label="TREND" confidence={2} />)
  expect(screen.getByText('TREND')).toBeInTheDocument()
})

test('renders OBSERVATION label', () => {
  render(<ConfidenceBadge label="OBSERVATION" confidence={0} />)
  expect(screen.getByText('OBSERVATION')).toBeInTheDocument()
})

test('renders confidence score', () => {
  render(<ConfidenceBadge label="TRUE_INSIGHT" confidence={5} />)
  expect(screen.getByText('5 / 5')).toBeInTheDocument()
})

test('applies dark style for TRUE_INSIGHT', () => {
  const { container } = render(<ConfidenceBadge label="TRUE_INSIGHT" confidence={5} />)
  const badge = container.querySelector('[data-label="TRUE_INSIGHT"]')
  expect(badge).toHaveClass('bg-zinc-900')
})

test('applies amber style for CANDIDATE_INSIGHT with dark text', () => {
  const { container } = render(<ConfidenceBadge label="CANDIDATE_INSIGHT" confidence={3} />)
  const badge = container.querySelector('[data-label="CANDIDATE_INSIGHT"]')
  expect(badge).toHaveClass('bg-amber-400')
  expect(badge).toHaveClass('text-amber-900')
})
