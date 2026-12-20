// שמות התפקידים חייבים להיות זהים למה שהשרת מחזיר
export const ROLES = {
  CUSTOMER: 'customer',
  AGENT: 'agent',
  MANAGER: 'manager'
}

const HOME_BY_ROLE = {
  [ROLES.CUSTOMER]: '/customer',
  [ROLES.AGENT]: '/agent',
  [ROLES.MANAGER]: '/manager'
}

// מחזיר את מסך הבית של התפקיד, או undefined אם התפקיד לא מוכר
export const homePathFor = (role) => HOME_BY_ROLE[role]
