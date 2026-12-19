import { combineReducers, configureStore } from '@reduxjs/toolkit'

import authReducer from './auth/authSlice'
import preferencesReducer from './auth/preferencesSlice'
import coursesReducer from './courses/coursesSlice'
import catalogReducer from './courses/catalogSlice'
import homeReducer from './courses/homeSlice'
import coursePageReducer from './courses/coursePageSlice'
import adminReducer from './admin/adminSlice'
import instructorDashboardReducer from './instructor/instructorSlice'
import uiReducer from './ui/uiSlice'
import profileReducer from './auth/profileSlice'

const rootReducer = combineReducers({
  auth: authReducer,
  preferences: preferencesReducer,
  courses: coursesReducer,
  catalog: catalogReducer,
  homeDiscovery: homeReducer,
  coursePage: coursePageReducer,
  admin: adminReducer,
  instructorDashboard: instructorDashboardReducer,
  ui: uiReducer,
  profile: profileReducer,
})

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({ thunk: true }),
})
