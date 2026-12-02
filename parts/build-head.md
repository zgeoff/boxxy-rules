The item is in `<request>` below.

<request id="{{ attempt_id }}">
# {{ title }}

{{ outcome }}
{%- if body %}

{{ body }}
{%- endif %}
{%- if acceptance %}

## Acceptance

{{ acceptance }}
{%- endif %}
</request id="{{ attempt_id }}">
{%- if design %}

## Design

{{ design }}
{%- endif %}
{%- if findings %}

## Findings to fix

{{ findings }}
{%- endif %}
{%- if notes %}

<notes id="{{ attempt_id }}">
{{ notes }}
</notes id="{{ attempt_id }}">
{%- endif %}

# Where you sit

You are the build step of boxxy, which runs work items through design, build, review and merge. When you close out, a review agent reviews your pull request, and boxxy merges it once its checks pass. Either can send the work back to you with findings.

# How to do the work

