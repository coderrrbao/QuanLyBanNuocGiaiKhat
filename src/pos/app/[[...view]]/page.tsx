import App from '../../src/App'

export default async function PosPage({
  params,
}: {
  params: Promise<{ view?: string[] }>
}) {
  const { view } = await params
  const initialView = view?.[0] as
    | 'login'
    | 'pos'
    | 'inventory'
    | 'cooking'
    | 'cancellation'
    | 'revenue'
    | 'invoice'
    | 'recipes'
    | undefined

  return <App initialView={initialView ?? 'login'} />
}
