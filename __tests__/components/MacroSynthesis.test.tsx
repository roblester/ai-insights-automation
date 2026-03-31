import { render, screen } from '@testing-library/react'
import { MacroSynthesis } from '@/components/MacroSynthesis'
import type { WeeklyReport } from '@/lib/types'

const mockSynthesis: WeeklyReport['synthesis'] = {
  macroArguments: [
    {
      title: 'The Test Argument',
      argument: 'This is the argument body.',
      supportingInsights: ['insight-001'],
      domains: ['music', 'aiTech'],
    },
  ],
  crossSourceSignals: [
    {
      topic: 'Test Signal',
      sources: [
        { name: 'Newsletter A', domain: 'music' },
        { name: 'Newsletter B', domain: 'aiTech' },
      ],
      pattern: 'Both say the same thing.',
      hypothesis: 'The shared truth.',
    },
  ],
}

test('renders macro argument title and body', () => {
  render(<MacroSynthesis synthesis={mockSynthesis} />)
  expect(screen.getByText('The Test Argument')).toBeInTheDocument()
  expect(screen.getByText('This is the argument body.')).toBeInTheDocument()
})

test('renders domain tags on macro argument', () => {
  render(<MacroSynthesis synthesis={mockSynthesis} />)
  expect(screen.getByText('music')).toBeInTheDocument()
  expect(screen.getByText('aiTech')).toBeInTheDocument()
})

test('renders cross-source signal topic and hypothesis', () => {
  render(<MacroSynthesis synthesis={mockSynthesis} />)
  expect(screen.getByText('Test Signal')).toBeInTheDocument()
  expect(screen.getByText('The shared truth.')).toBeInTheDocument()
})

test('renders signal source names', () => {
  render(<MacroSynthesis synthesis={mockSynthesis} />)
  expect(screen.getByText(/Newsletter A/)).toBeInTheDocument()
  expect(screen.getByText(/Newsletter B/)).toBeInTheDocument()
})
