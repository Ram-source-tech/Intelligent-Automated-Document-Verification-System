import { describe,it,expect } from 'vitest'
import { render,screen } from '@testing-library/react'
import { QueryClient,QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
describe('DocuMind app',()=>{it('renders the workspace shell',()=>{const q=new QueryClient();render(<QueryClientProvider client={q}><MemoryRouter><App/></MemoryRouter></QueryClientProvider>);expect(screen.getByText('documind')).toBeInTheDocument();expect(screen.getAllByText('Overview').length).toBeGreaterThan(0)})})
