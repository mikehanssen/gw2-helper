import { Check, TriangleAlert } from 'lucide-react'
import { PERMISSION_FEATURES, REQUIRED_PERMISSIONS, findMissingPermissions } from '@shared/permissions.ts'

export function PermissionChips({ granted }: Readonly<{ granted: readonly string[] }>) {
  const missing = findMissingPermissions(granted)
  const disabledFeatures = missing.flatMap((permission) => PERMISSION_FEATURES[permission] ?? [])

  return (
    <div className="permissions">
      <ul className="permission-chips" aria-label="API key permissions">
        {REQUIRED_PERMISSIONS.map((permission) => {
          const isGranted = !missing.includes(permission)
          return (
            <li key={permission} className={isGranted ? 'chip chip--done' : 'chip chip--muted'}>
              {isGranted && <Check size={12} strokeWidth={3} aria-hidden="true" />}
              {permission}
              {!isGranted && <span className="visually-hidden"> (missing)</span>}
            </li>
          )
        })}
      </ul>
      {missing.length > 0 && (
        <p className="permission-warning">
          <TriangleAlert size={14} strokeWidth={2} aria-hidden="true" />
          Missing {missing.join(', ')}.{' '}
          {disabledFeatures.length > 0 && `Disabled: ${disabledFeatures.join('; ')}.`}
        </p>
      )}
    </div>
  )
}
