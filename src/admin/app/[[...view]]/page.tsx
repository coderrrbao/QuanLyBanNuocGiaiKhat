import App from '../../App'

export default async function AdminPage({
  params,
}: {
  params: Promise<{ view?: string[] }>
}) {
  const { view } = await params
  return <App initialView={view?.[0] ?? 'login'} />
}
