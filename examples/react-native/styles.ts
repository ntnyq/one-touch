import { StyleSheet } from 'react-native'
import { STAGE_HEIGHT, TILE_SIZE } from './tile.ts'

export const styles = StyleSheet.create({
  field: {
    flex: 1,
    borderBottomWidth: 1,
    borderColor: '#8dada7',
    marginRight: 10,
    paddingVertical: 10,
  },
  panel: {
    flex: 1,
    minHeight: 180,
  },
  report: {
    marginTop: 12,
    gap: 4,
    paddingBottom: 20,
  },
  hidden: {
    display: 'none',
  },
  controls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bar: {
    height: 5,
    backgroundColor: '#17685c',
  },
  result: {
    fontWeight: '600',
    color: '#183a38',
  },
  link: {
    fontWeight: '700',
    color: '#17685c',
    paddingVertical: 8,
  },
  root: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#f6f8f5',
    padding: 24,
    gap: 10,
  },
  title: {
    fontSize: 24,
    color: '#183a38',
    fontWeight: '700',
  },
  description: {
    fontSize: 16,
    lineHeight: 23,
    color: '#405e5b',
  },
  stage: {
    height: STAGE_HEIGHT,
    flexShrink: 1,
    minHeight: 125,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e1ede9',
    borderRadius: 20,
    overflow: 'hidden',
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 24,
    backgroundColor: '#17685c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    color: 'white',
    fontSize: 50,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#17685c',
    borderRadius: 12,
  },
  label: {
    color: 'white',
    fontWeight: '600',
  },
})
