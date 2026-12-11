export type AccountType = 'admin' | 'participant'
export type AccountStatus = 'active' | 'disabled'

export type AuthUser = {
  id: string
  username: string
  accountType: AccountType
  status: AccountStatus
  familyId: string | null
  displayName: string | null
}

export type SessionResult = {
  user: AuthUser
}
