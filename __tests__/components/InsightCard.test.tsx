import { render, screen, fireEvent } from '@testing-library/react'
import { InsightCard } from '@/components/InsightCard'
import type { InsightEntry } from '@/lib/types'

const mockInsight: InsightEntry = {
  id: 'insight-test-001',
  label: 'TRUE_INSIGHT',
  confidence: 5,
  domain: 'music',
  sources: ['Test Newsletter'],
  observation: 'Test observation text.',
  behavior: 'Test behavior text.',
  insight: 'Test insight statement.',
  tension: 'Test tension description.',
  territory: ['Direction one', 'Direction two'],
  verificationNotes: {
    physicalReaction: { score: 1, rationale: 'Produces a reaction.' },
    holdsTension: { score: 1, rationale: 'Has tension.' },
    generatesTerritory: { score: 1, rationale: 'Opens territory.' },
    survivesAbstraction: { score: 1, rationale: 'Survives abstraction.' },
    uncomfortableToSay: { score: 1, rationale: 'Uncomfortable.' },
  },
}

test('renders observation, behavior, and insight text', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.getByText('Test observation text.')).toBeInTheDocument()
  expect(screen.getByText('Test behavior text.')).toBeInTheDocument()
  expect(screen.getByText('Test insight statement.')).toBeInTheDocument()
})

test('renders tension', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.getByText('Test tension description.')).toBeInTheDocument()
})

test('renders territory tags', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.getByText('Direction one')).toBeInTheDocument()
  expect(screen.getByText('Direction two')).toBeInTheDocument()
})

test('verification notes are hidden by default', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.queryByText('Produces a reaction.')).not.toBeInTheDocument()
})

test('verification notes expand on toggle click', () => {
  render(<InsightCard insight={mockInsight} />)
  fireEvent.click(screen.getByText(/verification details/i))
  expect(screen.getByText('Produces a reaction.')).toBeInTheDocument()
})

test('renders source attribution', () => {
  render(<InsightCard insight={mockInsight} />)
  expect(screen.getByText(/Test Newsletter/)).toBeInTheDocument()
})
