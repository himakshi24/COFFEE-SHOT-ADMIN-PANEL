import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { Simulate } from 'react-dom/test-utils'

const mountedRoots = []

export const render = (element) => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  act(() => root.render(element))
  mountedRoots.push({ container, root })
  return container
}

export const cleanup = () => {
  mountedRoots.splice(0).forEach(({ container, root }) => {
    act(() => root.unmount())
    container.remove()
  })
}

export const change = (element, value) => {
  act(() => {
    Simulate.change(element, { target: { name: element.name, value } })
  })
}

export const click = (element) => {
  act(() => Simulate.click(element))
}

export const submit = (form) => {
  act(() => Simulate.submit(form))
}

export const flushEffects = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10))
  })
}

export const jsonResponse = (data, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => data,
})
