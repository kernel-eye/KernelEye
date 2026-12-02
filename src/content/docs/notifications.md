---
title: Notifications
description: Send threshold alerts from any node to Discord, Microsoft Teams, Slack and email with the built-in Notification extension.
section: Features
order: 7
---
The Notification extension checks your thresholds against live metrics from every node and sends an alert when one is exceeded. It ships with KernelEye and is built on the [SPI](/docs/spi-extensions/).

## Channels

| Channel | Setting |
|---|---|
| Discord | Webhook URL, for example `https://discord.com/api/webhooks/{id}/{token}` |
| Microsoft Teams | Incoming webhook URL, for example `https://xxxx.webhook.office.com/webhookb2/...` |
| Slack | Incoming webhook URL, for example `https://hooks.slack.com/services/T.../B.../...` |
| Email | Any SMTP server, with optional TLS or STARTTLS and authentication |

You can configure several webhooks at once. Alerts go to every enabled webhook, and by email if email is enabled. A Discord URL is never sent to a Teams or Slack destination.

## Configure from the console

1. Open **Extensions** and choose **Notification**.
2. Add your webhook destinations and, optionally, email settings.
3. Add one or more thresholds: metric, level, value and an optional node.
4. Set **Enable notifications** and the **Check interval**.
5. Click **Save**. KernelEye stores the settings in MongoDB and runs one check immediately so you can see the result.

Use **Send test notification** to check that every destination receives a message.

## What can be monitored

| `metric_type` | Levels | Value compared | Unit |
|---|---|---|---|
| `dns_latency` | node, pod, container | Average DNS latency | µs |
| `rtt` | node, pod, container | Average TCP connect latency | µs |
| `sched_latency` | node, pod, container | Average run-queue delay | µs |
| `disk_io` | node, pod, container | Total bytes read and written | bytes |
| `node_system` | node | CPU usage and memory usage, each checked separately | % |

An alert fires when the value is at or above `threshold_value`. Each threshold can be limited to one node with `node_name`; leave it empty to check every node.

The console's metric list also offers `tcp_metrics`, `service_health`, `nat_metadata` and `packet_distribution`. Thresholds on those metrics are saved but not evaluated in this release.

Values are lifetime averages and totals since the daemon started, so a short spike moves them slowly.

## Settings

| Key | Default | Description |
|---|---|---|
| `enabled` | `true` | Pauses or resumes all alerts without losing the configuration |
| `interval_seconds` | `15` | How often thresholds are checked, in seconds. Minimum 5. |
| `webhooks` | `[]` | List of destinations, each with `type` (`discord`, `teams` or `slack`), `url` and `enabled` |
| `thresholds` | `[]` | List of rules, each with `metric_type`, `level`, `threshold_value` and optional `node_name` |
| `email_enabled` | `false` | Also send alerts by email |
| `smtp_host`, `smtp_port` | —, `587` | SMTP server. Usually port 587 (STARTTLS) or 465 (TLS). |
| `smtp_use_tls` | `true` | Use TLS or STARTTLS |
| `smtp_username`, `smtp_password` | — | Leave empty if the server needs no authentication. Spaces are removed from the password, so app passwords can be pasted as shown. |
| `email_from` | — | Sender address |
| `email_to` | — | Comma-separated recipients |

Older configurations with a single `webhook_type` and `webhook_url` (Discord), `webhook_url_teams` or `webhook_url_slack`, and a single top-level `metric_type`, `level`, `threshold_value` and `node_name`, are still read when the lists are empty.

## Alert frequency

- Each alert is sent at most once every 5 minutes. The cooldown is tracked per alert, so a new pod or node crossing a threshold is reported immediately.
- Email is batched: one email lists every current alert, and at most one email is sent per 5 minutes.
- **Save** and `POST /api/extensions/notification/trigger` run one check immediately and send any alerts without the cooldown.

Every daemon runs the extension and can see every node's metrics, so with several nodes the same alert may be sent by more than one daemon.

## API

```bash
# Read the saved configuration
curl http://localhost:8080/api/extensions/notification/config

# Save a configuration
curl -X POST http://localhost:8080/api/extensions/notification/config \
  -H 'Content-Type: application/json' -d '{
    "enabled": true,
    "interval_seconds": 15,
    "webhooks": [
      { "type": "slack", "url": "https://hooks.slack.com/services/T000/B000/XXXX", "enabled": true }
    ],
    "thresholds": [
      { "metric_type": "dns_latency", "level": "pod", "threshold_value": 20000 },
      { "metric_type": "node_system", "level": "node", "threshold_value": 90, "node_name": "worker-1" }
    ]
  }'

# Run one check now
curl -X POST http://localhost:8080/api/extensions/notification/trigger

# Send a test message to every destination
curl -X POST http://localhost:8080/api/extensions/notification/test
```

Saving returns `{"status":"ok"}`.

## Storage

The configuration is one document with `key: "default"` in the `extension_notification_config` collection of the `kerneleye` database. Change these with `EXTENSION_MONGO_URI`, `EXTENSION_MONGO_DB` and `EXTENSION_MONGO_COLLECTION`. Each daemon reloads the configuration from MongoDB on every check, so a change takes effect on every node within one interval.

> The SMTP password is stored in MongoDB as plain text. Use an app password with limited scope, and protect MongoDB. See [Security](/docs/security/).

## Troubleshooting

Every notification log line starts with `[Notification]`, and email lines with `[Notification] [EMAIL]`. See [Logs and debugging](/docs/logs-debugging/#notifications-and-email) for commands that collect them from every node.
