import { connectGateway } from '@atcx/client/gateway';
import type { Plugin } from '@boxxy/kit';
import { hostReporter } from '@boxxy/kit/server';
import type { FunctionBody, ReporterPort } from '@boxxy/kit/server';
import { atcMessage } from '../atc-message.ts';
import { atcPlugin } from '../atc-plugin.ts';
import { writeAtcMessage } from './write-atc-message.ts';

// The server install resolves each secret while it parses its configuration, so the plug-in gets
// the token as a plain value.
export interface AtcConfig {
  // the base URL of atc's gateway
  readonly url: string;

  // a bearer token whose atc grant holds the `message` scope
  readonly token: string;
}

// The shape the server takes from a plug-in's server entry.
export interface AtcServerPlugin {
  readonly plugin: Plugin;
  readonly hosts: Readonly<Record<string, never>>;
  readonly functions: Readonly<Record<string, FunctionBody>>;
  readonly reporters: Readonly<Record<string, ReporterPort>>;
}

export function atc(config: AtcConfig): AtcServerPlugin {
  const fleet = connectGateway({ url: config.url, token: config.token });

  return {
    plugin: atcPlugin,
    hosts: {},
    functions: {},
    reporters: {
      [atcMessage.name]: hostReporter(atcMessage, (delivery, context) =>
        writeAtcMessage(fleet, delivery, context.settings.session),
      ),
    },
  };
}
