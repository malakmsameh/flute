import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { persistReducer, persistStore } from 'redux-persist'
import storageSession from 'redux-persist/es/storage/session'

import authReducer from './auth/authSlice'
import preferencesReducer from './auth/preferencesSlice'
import coursesReducer from './courses/coursesSlice'
import catalogReducer from './courses/catalogSlice'
import homeReducer from './courses/homeSlice'
import coursePageReducer from './courses/coursePageSlice'
import adminReducer from './admin/adminSlice'
import instructorDashboardReducer from './instructor/instructorSlice'

const authPersistConfig = {
  key: 'browserAccount',
  storage: storageSession,
  whitelist: ['account', 'accountType', 'isAuthenticated'],
}

const rootReducer = combineReducers({
  auth: persistReducer(authPersistConfig, authReducer),
  preferences: preferencesReducer,
  courses: coursesReducer,
  catalog: catalogReducer,
  homeDiscovery: homeReducer,
  coursePage: coursePageReducer,
  admin: adminReducer,
  instructorDashboard: instructorDashboardReducer,
})

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [
          'persist/PERSIST',
          'persist/REHYDRATE',
          'persist/REGISTER',
          'persist/FLUSH',
          'persist/PAUSE',
          'persist/PURGE',
        ],
      },
    }),
})


export const persistor = persistStore(store)
