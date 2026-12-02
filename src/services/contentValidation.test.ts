import { describe, expect, it } from 'vitest'
import { validateContentRow } from './contentValidation'

describe('content row validation against the content tables', () => {
  it('applies the project schema defaults for technologies, visibility, and ordering', () => {
    expect(validateContentRow('projects', { title: 'Case study', slug: 'case-study', summary: 'A short summary' })).toMatchObject({
      title: 'Case study', slug: 'case-study', technologies: [], is_published: false, display_order: 0,
    })
  })

  it('allows projects without a repository and validates GitHub repository URLs', () => {
    expect(validateContentRow('projects', {
      title: 'Case study', slug: 'case-study', summary: 'A short summary', repository_url: '',
    })).toMatchObject({ repository_url: null })
    expect(validateContentRow('projects', {
      title: 'Case study', slug: 'case-study', summary: 'A short summary',
      repository_url: 'https://github.com/Geotech-ally/geotech',
    }).repository_url).toBe('https://github.com/Geotech-ally/geotech')
    expect(() => validateContentRow('projects', {
      title: 'Case study', slug: 'case-study', summary: 'A short summary',
      repository_url: 'javascript:alert(1)',
    })).toThrow(/required fields/i)
  })

  it('requires a unique-key slug value and the non-null fields for each content kind', () => {
    expect(() => validateContentRow('projects', { title: 'Case study', summary: 'Missing slug' })).toThrow(/required fields/i)
    expect(() => validateContentRow('testimonials', { author: 'Example', quote: '' })).toThrow(/required fields/i)
    expect(() => validateContentRow('blog_posts', { title: 'Draft', slug: 'draft', technologies: [] })).toThrow(/required fields/i)
  })

  it('keeps nullable database fields nullable and rejects columns from another table', () => {
    expect(validateContentRow('testimonials', { author: 'Example', quote: 'Fictional quote', role: null }).role).toBeNull()
    expect(() => validateContentRow('testimonials', { author: 'Example', quote: 'Fictional quote', technologies: [] })).toThrow(/required fields/i)
  })

  it('does not allow a published article with an empty body', () => {
    expect(() => validateContentRow('blog_posts', { title: 'Published', slug: 'published', is_published: true })).toThrow(/required fields/i)
    expect(validateContentRow('blog_posts', { title: 'Draft', slug: 'draft' }).body).toBe('')
  })
})


describe('company profile validation', () => {
  it('accepts draft company profile content for administrator review', () => {
    const row = validateContentRow('company_profile', {
      company_name: 'Nexyvon Technologies',
      introduction: 'Draft intro',
      mission: 'Draft mission',
      vision: 'Draft vision',
      core_values: ['Quality'],
      objectives: ['Deliver value'],
      capabilities: ['Development'],
      team: [{ name: 'Ada', role: 'Lead', bio: 'Bio', image_url: 'https://example.test/a.jpg' }],
      contact: { email: 'info@example.test' },
      is_published: false,
    })
    expect(row).toMatchObject({ company_name: 'Nexyvon Technologies', is_published: false, slug: 'default' })
    expect(Array.isArray(row.core_values)).toBe(true)
  })

  it('requires a company name and rejects invalid structure', () => {
    expect(() => validateContentRow('company_profile', { company_name: '', introduction: 'x' })).toThrow(/required fields/i)
    expect(() => validateContentRow('company_profile', { company_name: 'Nexyvon', core_values: 'nope' as any })).toThrow(/required fields/i)
  })
})
