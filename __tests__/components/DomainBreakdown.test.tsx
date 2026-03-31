import { render, screen } from '@testing-library/react'
import { DomainBreakdown } from '@/components/DomainBreakdown'
import type { DomainSection } from '@/lib/types'

const mockSection: DomainSection = {
  insights: [
    {
      id: 'test-001',
      label: 'TRUE_INSIGHT',
      confidence: 5,
      domain: 'music',
      sources: ['Test Source'],
      observation: 'Observation text.',
      behavior: 'Behavior text.',
      insight: 'Insight text.',
      tension: 'Tension text.',
      territory: ['Direction one'],
      verificationNotes: {
        physicalReaction: { score: 1, rationale: 'Yes.' },
        holdsTension: { score: 1, rationale: 'Yes.' },
        generatesTerritory: { score: 1, rationale: 'Yes.' },
        survivesAbstraction: { score: 1, rationale: 'Yes.' },
        uncomfortableToSay: { score: 1, rationale: 'Yes.' },
      },
    },
  ],
}

test('renders domain label', () => {
  render(<DomainBreakdown label="Music & the Music Industry" section={mockSection} />)
  expect(screen.getByText('Music & the Music Industry')).toBeInTheDocument()
})

test('renders insights within the section', () => {
  render(<DomainBreakdown label="Music & the Music Industry" section={mockSection} />)
  expect(screen.getByText('Insight text.')).toBeInTheDocument()
})

test('renders empty state when no insights', () => {
  render(<DomainBreakdown label="Creative Strategy" section={{ insights: [] }} />)
  expect(screen.getByText(/no insights/i)).toBeInTheDocument()
})

test('renders higher-confidence insight before lower-confidence', () => {
  const section: DomainSection = {
    insights: [
      { ...mockSection.insights[0], id: 'low', confidence: 2, insight: 'Low confidence insight.' },
      { ...mockSection.insights[0], id: 'high', confidence: 5, insight: 'High confidence insight.' },
    ],
  }
  render(<DomainBreakdown label="Test" section={section} />)
  const allInsights = screen.getAllByText(/confidence insight/)
  expect(allInsights[0].textContent).toContain('High confidence')
  expect(allInsights[1].textContent).toContain('Low confidence')
})
