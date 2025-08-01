import Reassibi
lityLabel="Optimize memory usage"
                />
                
                <AccessibleButton
                  title="Force Garbage Collection"
                  onPress={handleGarbageCollection}
                  variant="secondary"
                  style={styles.actionButton}
                  accessibilityLabel="Force garbage collection"
                />

                <AccessibleButton
                  title={isMonitoring ? "Stop Monitoring" : "Start Monitoring"}
                  onPress={isMonitoring ? stopMonitoring : startMonitoring}
                  variant="secondary"
                  style={styles.actionButton}
                  accessibilityLabel={isMonitoring ? "Stop memory monitoring" : "Start memory monitoring"}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    );
  };

  if (showDetailedView) {
    return (
      <View style={[styles.detailedContainer, style]}>
        {memoryInfo ? (
          <>
            <Text style={styles.detailedTitle}>Memory Monitor</Text>
            <View style={styles.detailedStats}>
              <Text style={styles.detailedStat}>
                Used: {formatBytes(memoryInfo.usedMemory)} / {formatBytes(memoryInfo.totalMemory)}
              </Text>
              <Text style={[
                styles.detailedPressure,
                { color: getMemoryPressureColor(memoryInfo.memoryPressure) }
              ]}>
                {memoryInfo.memoryPressure.toUpperCase()} PRESSURE
              </Text>
            </View>
            {memoryLeaks.length > 0 && (
              <Text style={styles.detailedLeaks}>
                ⚠️ {memoryLeaks.length} memory leak{memoryLeaks.length !== 1 ? 's' : ''} detected
              </Text>
            )}
          </>
        ) : (
          <Text style={styles.loadingText}>Loading memory info...</Text>
        )}
      </View>
    );
  }

  return (
    <>
      {renderCompactView()}
      {renderDetailedModal()}
    </>
  );
};

const styles = StyleSheet.create({
  compactContainer: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.sm,
    minWidth: 120,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compactContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  compactTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  compactValue: {
    ...typography.subtitle,
    fontWeight: 'bold',
  },
  pressureIndicator: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  pressureBar: {
    height: '100%',
    borderRadius: 2,
  },
  leakIndicator: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#dc3545',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  leakText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  detailedContainer: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailedTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  detailedStats: {
    marginBottom: spacing.sm,
  },
  detailedStat: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  detailedPressure: {
    ...typography.caption,
    fontWeight: 'bold',
  },
  detailedLeaks: {
    ...typography.caption,
    color: '#dc3545',
    fontWeight: '600',
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: colors.textSecondary,
  },
  modalContent: {
    flex: 1,
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  memoryStats: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  statLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  statValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  memoryBarContainer: {
    marginTop: spacing.md,
  },
  memoryBar: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  memoryBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  memoryBarLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  leakItem: {
    backgroundColor: '#fff3cd',
    borderLeftWidth: 4,
    borderLeftColor: '#dc3545',
    padding: spacing.sm,
    marginBottom: spacing.sm,
    borderRadius: 4,
  },
  leakComponent: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontWeight: 'bold',
    marginBottom: spacing.xs,
  },
  leakDetails: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  leakTimestamp: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  actionButtons: {
    gap: spacing.sm,
  },
  actionButton: {
    alignSelf: 'flex-start',
  },
});

export default MemoryMonitor;