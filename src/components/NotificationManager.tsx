ig
.quietHoursEnd}
                </Text>
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );

  if (showDetailedView) {
    return (
      <View style={[styles.detailedContainer, style]}>
        <Text style={styles.detailedTitle}>Notifications</Text>
        <View style={styles.detailedStats}>
          <Text style={styles.detailedStat}>
            Status: {canSendNotifications ? 'Active' : 'Inactive'}
          </Text>
          <Text style={styles.detailedStat}>
            Pending: {pendingNotifications.length}
          </Text>
          <Text style={styles.detailedStat}>
            App State: {appStateInfo.current}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <>
      {renderCompactView()}
      {renderDetailedModal()}
      {renderConfigModal()}
    </>
  );
};

const styles = StyleSheet.create({
  compactContainer: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compactHeader: {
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
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  compactStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  compactStat: {
    ...typography.caption,
    color: colors.textSecondary,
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
    gap: spacing.xs,
  },
  detailedStat: {
    ...typography.body,
    color: colors.textSecondary,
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
  statusGrid: {
    gap: spacing.md,
  },
  statusItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  statusLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  statusValue: {
    ...typography.body,
    fontWeight: '600',
  },
  appStateInfo: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
  },
  appStateItem: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  appStateValue: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  notificationItem: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  notificationTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  notificationCategory: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.primaryLight || colors.primary + '20',
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 4,
  },
  notificationMessage: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  notificationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  notificationTime: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  notificationStatus: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  statusBadge: {
    ...typography.caption,
    color: colors.white,
    backgroundColor: '#28a745',
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 10,
  },
  interactedBadge: {
    backgroundColor: colors.primary,
  },
  cancelButton: {
    backgroundColor: '#dc3545',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 4,
  },
  cancelButtonText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '600',
  },
  actionButtons: {
    gap: spacing.sm,
  },
  actionButton: {
    alignSelf: 'flex-start',
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  controlLabel: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  quietHoursInfo: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    fontStyle: 'italic',
  },
});

export default NotificationManager;